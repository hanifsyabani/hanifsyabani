import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deriveActivity, languageShares, derive } from "../src/stats/derive.mjs";
import { validateProfile } from "../src/stats/validate.mjs";
import { loadFonts } from "../src/render/fonts.mjs";
import { rollNumber, sqPath, resetAnim } from "../src/render/svg.mjs";
import { allTiles } from "../src/cards/index.mjs";
import { THEMES } from "../src/render/theme.mjs";
import { renderReadme } from "../src/readme.mjs";
import { R } from "../src/render/theme.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SIZE_BUDGET = 150 * 1024;

test("streaks: current and longest", () => {
  const mk = (counts) => counts.map((c, i) => ({ date: `2026-01-${String(i + 1).padStart(2, "0")}`, contributionCount: c, weekday: i % 7 }));
  const a = deriveActivity(mk([1, 1, 0, 1, 1, 1, 0, 2]));
  assert.equal(a.longestStreak, 3);
  assert.equal(a.currentStreak, 1);
  // today empty: streak counts from yesterday
  const b = deriveActivity(mk([1, 1, 1, 0]));
  assert.equal(b.currentStreak, 3);
  assert.equal(b.activeDays, 3);
  assert.equal(b.biggestDay.count, 1);
});

test("largest-remainder language shares sum to 100", () => {
  const edges = (pairs) => pairs.map(([name, size]) => ({ size, node: { name } }));
  const shares = languageShares([
    { weight: 3, edges: edges([["Go", 700], ["TypeScript", 300]]) },
    { weight: 1, edges: edges([["Kotlin", 500], ["Go", 500]]) },
  ]);
  assert.equal(shares.reduce((a, l) => a + l.pct, 0), 100);
  assert.equal(shares[0].name, "Go");
  assert.ok(shares.every((l) => Number.isInteger(l.pct)));
});

test("empty language input", () => {
  assert.deepEqual(languageShares([]), []);
});

test("profile.json validates", async () => {
  const p = JSON.parse(await readFile(path.join(ROOT, "data", "profile.json"), "utf8"));
  assert.ok(validateProfile(p));
});

test("a local CV is a linked PDF under assets", async () => {
  const profile = validateProfile(await readData("profile"));
  assert.throws(() => validateProfile({...profile, cv: "assets/../private.pdf"}), /cv/);
  if (!profile.cv?.startsWith("assets/")) return;
  const file = await readFile(path.join(ROOT, "..", profile.cv));
  assert.equal(file.subarray(0, 5).toString(), "%PDF-");
  const readme = await readFile(path.join(ROOT, "..", "README.md"), "utf8");
  assert.ok(readme.includes('href="' + profile.cv + '"'));
});

test("validator rejects bad shapes", () => {
  assert.throws(() => validateProfile({ name: "x" }), /handle/);
});

test("generated SVGs are safe, sized and titled", async () => {
  const dir = path.join(ROOT, "dist", "cards");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".svg"));
  assert.ok(files.length >= 2, "expected generated SVGs in dist/cards (run `npm run generate` first)");
  for (const f of files) {
    const svg = await readFile(path.join(dir, f), "utf8");
    assert.ok(Buffer.byteLength(svg) <= SIZE_BUDGET, `${f} over size budget`);
    assert.match(svg, /^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, `${f} missing svg root`);
    assert.match(svg, /<title>[^<]+<\/title>/, `${f} missing <title>`);
    assert.doesNotMatch(svg, /<script|<foreignObject|<image/i, `${f} has forbidden element`);
    // no external http(s) refs except the xmlns namespace
    const external = svg.match(/(?:href="|url\()https?:\/\//);
    assert.equal(external, null, `${f} references external URL`);
    // balanced tags: parses as XML-ish (every <g> closed, quotes balanced per tag)
    const opens = (svg.match(/<g[\s>]/g) || []).length;
    const closes = (svg.match(/<\/g>/g) || []).length;
    assert.equal(opens, closes, `${f} unbalanced <g> tags`);
    assert.doesNotMatch(svg, /&(?!amp;|lt;|gt;|quot;|#)/, `${f} has unescaped ampersand`);
    // deterministic: no timestamps
    assert.doesNotMatch(svg, /\d{4}-\d{2}-\d{2}T\d{2}:/, `${f} contains a timestamp`);
  }
});

test("digit-roll: one 0-9 strip per digit, final value at rest, separators static", async () => {
  await loadFonts();
  resetAnim();
  const out = rollNumber(0, 100, "10,086", { size: 40, fill: "#000" });
  const strips = out.match(/<g class="roll" style="--from:([\d.]+)px/g);
  assert.equal(strips.length, 5, "five digits, comma is not rolled");
  // every strip holds 0..9 and the final digit sits on the baseline (y=100)
  for (const [i, d] of [..."10086"].entries()) {
    const strip = out.split('<g class="roll"')[i + 1].split("</g>")[0];
    assert.equal((strip.match(/<text /g) || []).length, 10);
    assert.match(strip, new RegExp(`y="100"[^>]*>${d}<`));
  }
  assert.match(out, />,</);
  assert.match(out, /clip-path="url\(#dr\d+\)"/);
});

test("squircle: concentric radius tokens and a closed continuous path", () => {
  assert.equal(R.tile, R.card - R.pad);
  assert.equal(R.chip, R.tile - R.inset);
  const d = sqPath(0, 0, 100, 60, 16);
  assert.match(d, /^M20 0H80C98.2 0 100 1.8 100 20/); // 1.25·r ramp, 0.09·a control
  assert.ok(d.endsWith("Z"));
  assert.match(sqPath(0, 0, 100, 20, 10), /A10 10/); // r = h/2 -> capsule
});

test("cards never set corner radii by hand (all go through sq()/R tokens)", async () => {
  const dir = path.join(ROOT, "src", "cards");
  for (const f of await readdir(dir)) {
    const src = await readFile(path.join(dir, f), "utf8");
    assert.doesNotMatch(src, /\brx=|\bry=/, `${f} uses a raw rx/ry`);
  }
});

test("README generator: every tile linked or intentionally unlinked, no emoji, no target=", () => {
  const tiles = [
    { key: "a", slot: "full", href: "https://x.test/?a=1&b=2", alt: "A <b>", themed: true },
    { key: "b", slot: "third", group: "g", href: "https://y.test", alt: "B" },
    { key: "c", slot: "third", group: "g", href: "mailto:me@x.test", alt: "C" },
  ];
  const md = renderReadme({ profile: { handle: "me" } }, tiles, "<!-- tiles: a -->\n<div><!-- tiles: g --></div> {{handle}}");
  assert.match(md, /<a href="https:\/\/x.test\/\?a=1&amp;b=2"><picture><source media="\(prefers-color-scheme: dark\)" srcset="profile\/dist\/cards\/a-dark.svg"><img src="profile\/dist\/cards\/a-light.svg" width="100%" alt="A &lt;b>"><\/picture><\/a>/);
  assert.match(md, /<\/a><a href="mailto:/, "no whitespace between inline tiles");
  assert.match(md, /width="33.33%"/);
  assert.match(md, / me$/);
  assert.throws(() => renderReadme({ profile: { handle: "me" } }, tiles, "<!-- tiles: a -->"), /not placed/);
});

test("generated README.md uses local tiles with no broken placeholders", async () => {
  const md = await readFile(path.join(ROOT, "..", "README.md"), "utf8");
  const files = new Set(await readdir(path.join(ROOT, "dist", "cards")));
  for (const [, f] of md.matchAll(/profile\/dist\/cards\/([^"]+\.svg)/g)) assert.ok(files.has(f), `README references missing ${f}`);
  assert.doesNotMatch(md, /target=|\sstyle=|\sclass=|readme-typing-svg/);
  for (const file of files) assert.ok(md.includes("profile/dist/cards/" + file), "unused file " + file);
  assert.doesNotMatch(md, /href="(?:#|mailto:|)"|undefined|NaN|your\.email@example\.com/);
  assert.match(md, /profile\/dist\/cards\/hero\.svg/);
  assert.match(md, /profile\/dist\/cards\/activity\.svg/);
});

const readData = async name => JSON.parse(await readFile(path.join(ROOT, "data", name + ".json"), "utf8"));

test("yearly totals and consecutive daily observations agree with the snapshot", async () => {
  const s = await readData("stats");
  assert.equal(s.login, (await readData("profile")).handle);
  assert.equal(s.yearly.reduce((n,y) => n + y.count, 0), s.allTime.contributions);
  assert.equal(s.recent.days.reduce((n,d) => n + d.contributionCount, 0), s.recent.contributions);
  assert.ok(s.recent.days.length > 0 && s.recent.days.length <= 365);
  s.recent.days.forEach((d,i) => {
    if (i) assert.equal(Date.parse(d.date) - Date.parse(s.recent.days[i-1].date), 86400000);
    assert.equal(new Date(d.date).getUTCDay(), d.weekday);
  });
});

test("blank entries never produce empty sections or links", async () => {
  const profile = validateProfile({
    name: "Test", handle: "test", headline: "Developer", website: "", email: "",
    experience: [{ role: "", company: "", highlights: [""] }], education: [{school: ""}],
    certifications: [{name: ""}], projects: [{name: "", stack: []}], blog_posts: [{title: ""}],
    recent_repos: {limit: 0}
  });
  const tiles = allTiles({profile, stats: derive(await readData("stats"), profile)});
  const html = renderReadme({profile}, tiles);
  assert.doesNotMatch(html, /mailto:|experience|education|certifications|h-projects|h-shipped|h-writing|wakatime|undefined/);
});

test("manual content renders in both themes with correct links", async () => {
  await loadFonts();
  const profile = validateProfile({
    name: "Test User", handle: "test", headline: "Developer", email: "me@x.test",
    website: "https://x.test", cv: "https://x.test/cv.pdf", availability: "Open to work",
    location: "Jakarta", now: "A & B", stack: {Tools:["Python", "Unknown tool"]},
    experience: [{role: "Engineer", company:"A&B", start:"2025-01", highlights:["Built a site"]}],
    education: [{school:"School", degree:"CS", year:"2021–2025", gpa:"3.9", highlights:["Research project"]}],
    certifications: [{name:"Course", issuer:"Issuer", year:"2024"}],
    projects: [{name:"One", repo:"test/demo", description:"A & B", stack:["JS"]}, {name:"Two", url:"https://x.test/demo"}],
    blog_posts: [{title:"A post", url:"https://x.test/post", date:"2025-01-01"}],
    recent_repos:{limit: 3, exclude:["hidden"]}
  });
  const snapshot = await readData("stats");
  snapshot.repos.public = ["demo","hidden","other"].map(name => ({name, stars: 0}));
  const stats = derive(snapshot, profile);
  assert.deepEqual(stats.recentRepos.map(r => r.name), ["other"]);
  const tiles = allTiles({profile, stats});
  const html = renderReadme({profile}, tiles);
  for (const key of ["experience", "education", "certifications", "project-0", "project-1", "post-0", "stack"]) {
    assert.ok(tiles.some(t => t.key === key), key);
  }
  for (const url of ["https://github.com/test/demo", "https://x.test/demo", "mailto:me@x.test", "https://x.test/cv.pdf", "https://x.test/post"]) {
    assert.ok(html.includes('href="' + url + '"'), url);
  }
  for (const t of tiles) for (const theme of Object.values(THEMES)) {
    resetAnim();
    const card = t.draw(theme);
    if (t.key === "education") assert.match(card.body, /Research project/);
    assert.doesNotMatch(card.body, /undefined|NaN|Infinity/, t.key);
    assert.ok(card.h > 0 && card.w > 0);
  }
});

test("validator identifies incomplete projects and unsafe links", () => {
  const p = { name: "Test", handle: "test", headline: "Developer" };
  assert.throws(() => validateProfile({...p, projects: [{name:"Test"}]}), /projects\[0\]/);
  assert.throws(() => validateProfile({...p, website:"javascript:void(0)"}), /website/);
});
