import { graphql } from "./client.mjs";
import { META, YEAR, REPOS, RECENT, OSS_PRS } from "./queries.mjs";
import { languageShares } from "../stats/derive.mjs";

export async function collect(profile) {
  const login = profile.handle;
  const user = (await graphql(META, { login })).user;
  const now = new Date();
  const yearly = [], allTime = { contributions: 0, commits: 0, prs: 0, reviews: 0, issues: 0 };
  // Separate calendar years avoid double-counting the rolling 365-day window.
  for (let year = new Date(user.createdAt).getUTCFullYear(); year <= now.getUTCFullYear(); year++) {
    const from = new Date(Date.UTC(year, 0, 1));
    const to = new Date(Math.min(Date.UTC(year + 1, 0, 1) - 1000, now.getTime()));
    const cc = (await graphql(YEAR, { login, from, to })).user.contributionsCollection;
    const count = cc.contributionCalendar.totalContributions;
    yearly.push({ year, count });
    allTime.contributions += count;
    allTime.commits += cc.totalCommitContributions;
    allTime.prs += cc.totalPullRequestContributions;
    allTime.issues += cc.totalIssueContributions;
    allTime.reviews += cc.totalPullRequestReviewContributions;
  }

  const from = new Date(now);
  from.setUTCHours(0, 0, 0, 0);
  from.setUTCDate(from.getUTCDate() - 364);
  const cc = (await graphql(RECENT, { login, from, to: now })).user.contributionsCollection;
  const days = cc.contributionCalendar.weeks.flatMap(w => w.contributionDays)
    .filter(d => d.date >= from.toISOString().slice(0, 10) && d.date <= now.toISOString().slice(0, 10));
  if (!days.length) throw new Error("Empty contribution calendar");
  const recent = { days, contributions: days.reduce((n, d) => n + d.contributionCount, 0) };
  let cursor = null, stars = 0;
  const publicRepos = [];
  do {
    const page = (await graphql(REPOS, { login, cursor })).user.repositories;
    for (const repo of page.nodes) {
      stars += repo.stargazerCount;
      if (!repo.isFork && !repo.isArchived && repo.name.toLowerCase() !== login.toLowerCase()) publicRepos.push(repo);
    }
    cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (cursor);

  const weights = cc.commitContributionsByRepository
    .filter(r => r.repository && !r.repository.isPrivate)
    .map(r => ({ weight: r.contributions.totalCount, edges: r.repository.languages.edges }));
  const weighted = languageShares(weights);
  const languages = weighted.length ? weighted : languageShares(publicRepos.map(r => ({ weight: 1, edges: r.languages.edges })));
  const repos = publicRepos.map(r => ({
    name: r.name, language: r.primaryLanguage?.name || "", stars: r.stargazerCount, pushedAt: r.pushedAt?.slice(0, 10)
  }));
  const oss = await nonFatal("Public pull requests", () => collectOss(login));
  const wakatime = profile.wakatime ? await nonFatal("WakaTime", () => collectWakatime(profile.wakatime)) : null;
  return {
    login, createdAt: user.createdAt, followers: user.followers.totalCount, allTime, yearly, recent,
    languages, weighted: !!weighted.length, repos: { stars, public: repos }, oss, wakatime
  };
}

async function nonFatal(what, fn) {
  try { return await fn(); } catch (err) { console.error(`${what} failed (non-fatal): ${err.message}`); return null; }
}

// PRs in public repos not owned by the user. Private repos are filtered twice (query + isPrivate).
export async function collectOss(login) {
  const q = `is:pr author:${login} -user:${login} is:public`;
  let cursor = null, opened = 0, merged = 0;
  const repos = new Map();
  for (let page = 0; page < 10; page++) { // search API caps at 1000 results
    const s = (await graphql(OSS_PRS, { q, cursor })).search;
    for (const n of s.nodes) {
      if (!n?.repository || n.repository.isPrivate) continue;
      opened++;
      if (n.merged) merged++;
      const k = n.repository.nameWithOwner;
      const r = repos.get(k) || { name: k, owner: n.repository.owner.login, prs: 0, merged: 0 };
      r.prs++; if (n.merged) r.merged++;
      repos.set(k, r);
    }
    if (!s.pageInfo.hasNextPage) break;
    cursor = s.pageInfo.endCursor;
  }
  const top = [...repos.values()].sort((a, b) => b.prs - a.prs || a.name.localeCompare(b.name));
  const orgs = [...new Set(top.map((r) => r.owner))];
  return { opened, merged, repoCount: repos.size, top: top.slice(0, 8), orgs: orgs.slice(0, 6) };
}

// WakaTime public all-time stats (last_7_days needs auth; all_time does not).
export async function collectWakatime(user) {
  const res = await fetch(`https://wakatime.com/api/v1/users/@${user}/stats/all_time`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const d = (await res.json()).data;
  if (!d?.total_seconds) throw new Error("no data (stats still computing?)");
  const top = (arr, n) => (arr || []).slice(0, n).map((x) => ({ name: x.name, pct: Math.round(x.percent), hours: Math.round(x.total_seconds / 3600) }));
  return {
    user, hours: Math.round(d.total_seconds / 3600),
    dailyAvg: d.human_readable_daily_average || null,
    since: d.human_readable_range || null,
    languages: top(d.languages, 4),
    editors: top(d.editors, 3),
    os: top(d.operating_systems, 3),
  };
}
