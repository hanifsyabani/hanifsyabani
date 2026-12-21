import { text, anim, sq, shapes, deco } from "../render/svg.mjs";
import { wrap, truncate } from "../render/fonts.mjs";
import { PAL } from "../render/theme.mjs";
import { W, arrow, fmtDate } from "./kit.mjs";
import { ROW_H } from "./wakatime.mjs";

export function tiles({ profile: p, stats }) {
  const repo = stats.latestRepo;
  const rows = [
    p.now && ["Working on", p.now],
    p.learning && ["Learning", p.learning],
    repo && ["Latest push", repo.name, fmtDate(repo.pushedAt)]
  ].filter(Boolean);
  if (!rows.length) return [];
  const paired = !stats.wakatime && stats.yearly.length > 1;
  const slot = paired ? "half" : "full";
  const alt = rows.map(([title, value]) => title + " · " + value).join(". ");
  return [{
    key: "now", group: paired ? "time" : "now", slot,
    href: repo ? "https://github.com/" + p.handle + "/" + repo.name : p.website, alt,
    draw: () => {
      const w = W[slot], P = 28, h = paired ? ROW_H : 100 + rows.length * 62;
      let b = anim(text(P, 64, "Right now", { f: "display", size: 44, fill: PAL.ink }));
      const top = 90, rh = (h - top - 20) / rows.length;
      rows.forEach(([key, value, date], i) => {
        const y = top + rh * i;
        let row = sq(0, 0, w - 40, rh - 8, { fill: PAL.paper, opacity: 0.8 });
        const lines = paired ? wrap(value, "displaySemi", 20, w - 90, 2) : [truncate(value, "displaySemi", 19, w - 265)];
        if (paired) {
          const dy = (rh - 8 - 24 * lines.length) / 2;
          row += text(18, dy + 1, key, { f: "mono", size: 12, fill: "#672814" });
          if (date) row += text(w - 104, dy + 1, date, { f: "mono", size: 11, fill: "#672814", anchor: "end" });
          lines.forEach((line, j) => row += text(18, dy + 29 + j * 23, line, { f: "displaySemi", size: 20, fill: PAL.ink }));
        } else {
          row += text(18, 31, key, { f: "mono", size: 12, fill: "#672814" });
          row += text(155, 34, lines[0], { f: "displaySemi", size: 19, fill: PAL.ink });
        }
        if (date) row += arrow(w - 84, (rh - 8) / 2 - 14, { fill: PAL.ink, color: PAL.paper });
        b += anim(row, "rise", 20, y);
      });
      const decor = deco(shapes.wedge(w, 0, 125, PAL.pink, 90, 180), "drift", 0.25) +
        deco(shapes.squiggle(w - 164, 48, 124, 11, PAL.ink, 4, 5), "fade", 0.35) + shapes.grain(w, h);
      return { w, h, title: alt, body: b, decor, bg: PAL.orange };
    }
  }];
}
