import { readFileSync } from "node:fs";
import { text, anim, sq, shapes, deco } from "../render/svg.mjs";
import { fit, truncate } from "../render/fonts.mjs";
import { PAL } from "../render/theme.mjs";
import { W, icon, arrow, slotFor } from "./kit.mjs";

const SOCIAL = JSON.parse(readFileSync(new URL("../../assets/icons/socials.json", import.meta.url), "utf8"));

export function tiles({ profile: p }) {
  const home = "https://github.com/" + p.handle;
  const links = [
    ...p.socials,
    p.email && { label: "Email", icon: "email", url: "mailto:" + p.email },
    p.website && { label: "Portfolio", icon: "website", url: p.website },
    p.cv && { label: "View CV", icon: "cv", url: p.cv },
    p.blog && { label: "Blog", icon: "website", url: p.blog }
  ].filter(Boolean);
  if (links.length < 3) links.unshift({ label: "GitHub", icon: "github", url: home });
  return [
    { key: "footer", slot: "full", href: p.email ? "mailto:" + p.email : p.socials[0]?.url || home, alt: "Let's connect", draw: banner },
    ...links.map((s, i) => {
      const slot = slotFor(i, links.length, links.length === 4 ? 4 : 3);
      return { key: "social-" + i, slot, group: "socials", href: s.url, alt: s.label, draw: t => button(s, slot, t) };
    })
  ];
}

function banner() {
  const w = W.full, h = 192;
  const b = anim(text(36, 123, "Let’s connect", { f: "display", size: 82, fill: PAL.lime }));
  const decor = deco(shapes.blob(w - 138, 85, 140, PAL.blue), "fade") +
    deco(shapes.circle(w - 112, 90, 74, PAL.lime), "pop", 0.2, true) +
    deco(shapes.capsule(w - 218, 124, 149, 46, 28, PAL.pink), "spin", 0.35) +
    deco(shapes.sparkle(w - 49, 44, 33, PAL.paper), "spin", 0.45, true) +
    deco(shapes.squiggle(w - 306, 61, 123, 13, PAL.orange, 4, 6), "fade", 0.3) +
    shapes.grain(w, h, 0.06);
  return { w, h, title: "Let's connect", body: b, decor, bg: PAL.ink };
}

function button(s, slot, t) {
  const w = W[slot], h = 76;
  let b = anim(sq(14, 14, 48, 48, { r: "pill", fill: t.text }) +
    icon(SOCIAL[s.icon] || SOCIAL.website, 25, 25, 26, t.surface), "pop");
  const size = fit(s.label, "display", 21, w - 124, 15);
  b += anim(text(72, 38 + size * 0.34, truncate(s.label, "display", size, w - 124), { f: "display", size, fill: t.text }));
  b += anim(arrow(w - 46, 23, { fill: t.tile, color: t.text, s: 30 }), "pop");
  return { w, h, title: s.label, body: b, bg: t.surface, stroke: t.stroke, r: h / 2 };
}
