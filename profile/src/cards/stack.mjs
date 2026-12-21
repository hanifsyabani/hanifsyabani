import * as simpleIcons from "simple-icons";
import { text, anim, sq, shapes, deco } from "../render/svg.mjs";
import { truncate } from "../render/fonts.mjs";
import { PAL } from "../render/theme.mjs";
import { W, icon } from "./kit.mjs";

const normalize = s => s.toLowerCase().replace(/[^a-z0-9+#]/g, "");
const logos = new Map(Object.values(simpleIcons).filter(i => i?.title).map(i => [normalize(i.title), i]));

export function tiles({ profile }) {
  const groups = Object.entries(profile.stack || {}).filter(([, tools]) => tools.length);
  if (!groups.length) return [];
  const alt = groups.map(([label, tools]) => [label, tools.join(", ")].join(" · ")).join(". ");
  return [{
    key: "stack", slot: "full", alt,
    draw(t) {
      const w = W.full, tw = 205;
      let y = 90, b = anim(text(32, 57, "Tech stack", { f: "display", size: 33, fill: t.text }));
      for (const [label, tools] of groups) {
        b += anim(text(32, y + 35, truncate(label, "displaySemi", 19, 170), { f: "displaySemi", size: 19, fill: t.text }));
        tools.forEach((name, i) => {
          const logo = logos.get(normalize(name));
          const tone = logo && !["000000", "FFFFFF"].includes(logo.hex) ? "#" + logo.hex : t.text;
          let row = sq(0, 0, tw, 56, { fill: t.tile, stroke: t.stroke });
          row += logo ? icon(logo.path, 16, 14, 28, tone) : shapes.sparkle(30, 28, 13, PAL.orange);
          row += text(57, 34, truncate(name, "semibold", 16, tw - 69), { f: "semibold", size: 16, fill: t.text });
          b += anim(row, "pop", 215 + (i % 3) * (tw + 11), y + Math.floor(i / 3) * 66);
        });
        y += Math.ceil(tools.length / 3) * 66 + 4;
      }
      const decor = deco(shapes.circle(w - 35, -20, 75, PAL.orange) +
        shapes.rings(w - 35, -20, 86, PAL.orange, 2, 11, 2, 0.55), "pop", 0.3);
      return { w, h: y + 16, title: alt, body: b, decor, bg: t.surface, stroke: t.stroke };
    }
  }];
}
