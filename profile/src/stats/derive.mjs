// Pure derivations from the raw snapshot: streaks, rhythms, language shares.

export function deriveActivity(days) {
  const monthly = new Map(); // "YYYY-MM" -> count, insertion-ordered
  const weekday = Array(7).fill(0);
  let longest = 0, run = 0, activeDays = 0, biggestDay = { date: null, count: 0 };
  for (const d of days) {
    const m = d.date.slice(0, 7);
    monthly.set(m, (monthly.get(m) || 0) + d.contributionCount);
    weekday[d.weekday] += d.contributionCount;
    if (d.contributionCount > 0) { activeDays++; run++; longest = Math.max(longest, run); } else run = 0;
    if (d.contributionCount > biggestDay.count) biggestDay = { date: d.date, count: d.contributionCount };
  }
  // Current streak: today may still be empty — start from yesterday in that case.
  let current = 0;
  const rev = [...days].reverse();
  if (rev.length && rev[0].contributionCount === 0) rev.shift();
  for (const d of rev) { if (d.contributionCount > 0) current++; else break; }
  return { monthly: [...monthly.entries()], weekday, activeDays, longestStreak: longest, currentStreak: current, biggestDay };
}

// Weighted language shares with largest-remainder rounding to whole % summing to 100.
export function languageShares(weighted, topN = 6, exclude = ["HTML", "CSS", "SCSS", "Dockerfile", "Makefile", "Shell"]) {
  const totals = new Map();
  for (const { weight, edges } of weighted) {
    const sum = (edges || []).reduce((a, e) => a + e.size, 0);
    if (!sum || !weight) continue;
    for (const e of edges) {
      if (exclude.includes(e.node.name)) continue;
      totals.set(e.node.name, (totals.get(e.node.name) || 0) + (weight * e.size) / sum);
    }
  }
  const all = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const top = all.slice(0, topN).map(([name, v]) => ({ name, v }));
  const s = top.reduce((a, l) => a + l.v, 0);
  if (!s) return [];
  top.forEach((l) => (l.pct = (l.v / s) * 100));
  const rounded = top.map((l) => Math.floor(l.pct));
  let left = 100 - rounded.reduce((a, b) => a + b, 0);
  top
    .map((l, i) => [l.pct - rounded[i], i])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => { if (left-- > 0) rounded[i]++; });
  return top.map((l, i) => ({ name: l.name, pct: rounded[i] }));
}

export function derive(snapshot, profile) {
  const activity = deriveActivity(snapshot.recent.days);
  const excluded = new Set((profile.recent_repos?.exclude || []).map(s => s.toLowerCase()));
  const repos = snapshot.repos.public.filter(r => !excluded.has(r.name.toLowerCase()));
  const projects = Object.fromEntries(repos.map(r => [profile.handle + "/" + r.name, r]));
  const featured = new Set(profile.projects.map(p => p.repo?.toLowerCase()));
  const recentRepos = repos.filter(r => !featured.has((profile.handle + "/" + r.name).toLowerCase()))
    .slice(0, profile.recent_repos?.limit ?? 6);
  const wakatime = profile.wakatime && profile.wakatime === snapshot.wakatime?.user ? snapshot.wakatime : null;
  return { ...snapshot, activity, latestRepo: repos[0], projects, recentRepos, wakatime };
}
