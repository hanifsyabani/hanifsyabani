import { text, anim, sq, shapes, deco, fmt } from "../render/svg.mjs";
import { truncate, wrap } from "../render/fonts.mjs";
import { GROUP, accentText, CYCLE, PAL } from "../render/theme.mjs";
import { W, arrow, fmtDate, slotFor } from "./kit.mjs";

function header(key, title, note, href) {
  return {
    key: "h-" + key, slot: "full", href, alt: title,
    draw(t) {
      let b = anim(text(60, 51, title, { f: "display", size: 32, fill: t.text }));
      if (note) b += anim(text(W.full - 32, 48, truncate(note, "mono", 13, 380), { f: "mono", size: 13, fill: t.muted, anchor: "end" }), "fade");
      b += anim(shapes.sparkle(36, 40, 12, GROUP[key].shape), "spin");
      return { w: W.full, h: 80, body: b, bg: t.surface, stroke: t.stroke, title };
    }
  };
}

function project(p, i, live, slot, t) {
  const w = W[slot], h = 245;
  const color = CYCLE[i % CYCLE.length];
  const fg = [PAL.blue, PAL.violet].includes(color) ? PAL.paper : PAL.ink;
  let b = anim(sq(10, 10, w - 20, 85, { r: 26, fill: color }), "fade");
  b += anim(text(28, 79, p.name[0].toUpperCase(), { f: "display", size: 66, fill: fg }));
  b += deco(shapes.squiggle(w - 174, 55, 92, 12, fg, 3, 5, 0.45), "fade", 0.3);
  b += anim(arrow(w - 64, 35, { fill: fg, color, s: 34 }), "pop");
  b += anim(text(22, 130, truncate(p.name, "display", 22, w - 44), { f: "display", size: 22, fill: t.text }));
  wrap(p.description || "", "regular", 14, w - 44, 3).forEach((line, j) => {
    b += anim(text(22, 156 + j * 19, line, { size: 14, fill: t.muted }));
  });
  const stack = p.stack?.filter(Boolean).join(" · ") || live?.language || p.repo;
  const label = [stack, p.url && "Live demo"].filter(Boolean).join(" / ");
  b += anim(text(22, 221, truncate(label, "mono", 11.5, w - 44), { f: "mono", size: 11.5, fill: accentText("projects", t) }));
  return { w, h, body: b, bg: t.surface, stroke: t.stroke, title: p.name };
}

function repository(r, i, slot, t) {
  const w = W[slot], h = 144;
  const color = [PAL.teal, PAL.pink, PAL.orange, PAL.lavender, PAL.lime, PAL.blue][i % 6];
  let b = anim(sq(20, 22, 15, 15, { r: "pill", fill: color }), "pop");
  b += anim(text(45, 34, fmtDate(r.pushedAt), { f: "mono", size: 12, fill: t.muted }), "fade");
  b += anim(arrow(w - 52, 16, { fill: t.tile, color: t.text, s: 32 }), "pop");
  const lines = wrap(r.name.replace(/[-_]/g, " "), "display", 21, w - 42, 2);
  lines.forEach((line, j) => b += anim(text(21, 76 - 9 * (lines.length - 1) + j * 23, line, { f: "display", size: 21, fill: t.text })));
  const meta = [r.language || "GitHub", r.stars ? fmt(r.stars) + (r.stars === 1 ? " star" : " stars") : ""].filter(Boolean).join("  ·  ");
  b += anim(text(21, 120, truncate(meta, "mono", 12, w - 62), { f: "mono", size: 12, fill: accentText("shipped", t) }), "fade");
  const decor = deco(shapes.wedge(w, h, 45, color), "drift", 0.24);
  return { w, h, body: b, decor, bg: t.surface, stroke: t.stroke, title: r.name };
}

function post(p, slot, t) {
  const w = W[slot], h = 168;
  let b = anim(text(24, 34, fmtDate(p.date) || "Article", { f: "mono", size: 13, fill: accentText("writing", t) }));
  b += anim(arrow(w - 54, 18, { fill: t.tile, color: t.text }), "pop");
  wrap(p.title, "display", 22, w - 48, 2).forEach((l, j) => {
    b += anim(text(24, 76 + j * 26, l, { f: "display", size: 22, fill: t.text }));
  });
  if (p.description) b += anim(text(24, 139, truncate(p.description, "regular", 14, w - 88), { size: 14, fill: t.muted }));
  const decor = deco(shapes.wedge(w, h, 56, PAL.pink), "drift", 0.3);
  return { w, h, body: b, decor, bg: t.surface, stroke: t.stroke, title: p.title };
}

export function tiles({ profile: p, stats }) {
  const out = [];
  const home = "https://github.com/" + p.handle;
  if (p.projects.length) out.push(header("projects", "Featured projects", "", p.website));
  p.projects.forEach((item, i) => {
    const slot = slotFor(i, p.projects.length);
    out.push({
      key: "project-" + i, group: "projects", slot, href: item.url || "https://github.com/" + item.repo,
      alt: [item.name, item.description, item.stack?.join(", ")].filter(Boolean).join(" · "),
      draw: t => project(item, i, stats.projects[item.repo], slot, t)
    });
  });

  const repos = stats.recentRepos;
  if (repos.length) out.push(header("shipped", "Recent repositories", "Latest public pushes", "https://github.com/" + p.handle + "?tab=repositories&sort=updated"));
  repos.forEach((r, i) => {
    const slot = slotFor(i, repos.length);
    out.push({ key: "repo-" + i, slot, group: "shipped", href: home + "/" + r.name, alt: [r.name, r.language, r.pushedAt].filter(Boolean).join(" · "), draw: t => repository(r, i, slot, t) });
  });

  if (p.blog_posts.length) out.push(header("writing", "Latest writing", p.blog ? new URL(p.blog).hostname : "", p.blog));
  p.blog_posts.forEach((item, i) => {
    const slot = slotFor(i, p.blog_posts.length, 2);
    out.push({ key: "post-" + i, slot, group: "writing", href: item.url, alt: item.title, draw: t => post(item, slot, t) });
  });
  return out;
}
