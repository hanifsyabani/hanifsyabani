import { text, anim, sq, shapes, deco, pill } from "../render/svg.mjs";
import { fit, truncate, wrap } from "../render/fonts.mjs";
import { LOUD, PAL } from "../render/theme.mjs";
import { W } from "./kit.mjs";

const C = LOUD.hero;

export function tiles({ profile: p }) {
  const alt = [p.name, p.headline, p.tagline, p.availability, p.location].filter(Boolean).join(" · ");
  return [{ key: "hero", slot: "full", href: p.website || "https://github.com/" + p.handle, alt, draw: () => draw(p, alt) }];
}

// An H built from three keys, set on the same orbital rings as the reference.
function mark(x, y) {
  const mono = sq(-65, -66, 42, 132, { r: 14, fill: PAL.ink }) +
    sq(23, -66, 42, 132, { r: 14, fill: PAL.ink }) +
    sq(-38, -19, 75, 38, { r: 10, fill: PAL.ink }) +
    shapes.circle(44, -45, 9, PAL.lime);
  return deco(shapes.blob(x, y - 12, 165, PAL.blue, 0.62), "fade") +
    deco(shapes.rings(x, y, 137, PAL.paper, 4, 17, 1.2, 0.22), "fade", 0.2) +
    deco(shapes.circle(x, y, 117, PAL.lime) +
      `<g transform="translate(${x} ${y}) rotate(-12)">${mono}</g>`, "spin", 0.15, true) +
    deco(shapes.block(x - 108, y + 86, 85, -14, PAL.blue, 20) +
      `<path transform="translate(${x - 108} ${y + 86}) rotate(-14)" d="M-16 -10L-27 0L-16 10M16 -10L27 0L16 10M6 -18L-6 18" fill="none" stroke="${PAL.paper}" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"/>`, "spin", 0.35) +
    deco(shapes.sparkle(x + 90, y - 94, 37, PAL.paper), "spin", 0.48, true) +
    deco(shapes.wedge(W.full, y * 2, 150, PAL.pink), "drift", 0.36) +
    deco(shapes.burst(W.full - 50, y * 2 - 53, 21, PAL.ink, 6, 5), "pop", 0.58);
}

function draw(p, title) {
  const w = W.full, P = 40, tw = 501;
  const [first, ...rest] = p.name.trim().split(/\s+/);
  const lines = [first, rest.join(" ")].filter(Boolean);
  const size = Math.min(...lines.map(s => fit(s, "display", 90, tw)));
  let body = anim(text(P, 49, "@" + p.handle, { f: "mono", size: 15, fill: C.accent }), "rise");
  let y = 72;
  for (const [i, line] of lines.entries()) {
    y += size * (i ? 0.95 : 0.77);
    body += anim(text(P - 4, y, line, { f: "display", size, fill: i ? C.accent : C.fg }), "rise");
  }
  y += 48;
  body += anim(text(P, y, p.headline, { f: "displaySemi", size: fit(p.headline, "displaySemi", 27, tw), fill: C.fg }), "rise");
  if (p.tagline) {
    y += 7;
    for (const l of wrap(p.tagline, "regular", 17, tw - 30, 2)) {
      y += 23;
      body += anim(text(P, y, l, { size: 17, fill: C.sub }), "rise");
    }
  }
  const meta = [p.location, p.website?.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), p.email].filter(Boolean).join(" · ");
  if (meta) {
    const metaSize = fit(meta, "mono", 13, tw, 11);
    for (const line of wrap(meta, "mono", metaSize, tw, 2)) {
      y += 22;
      body += anim(text(P, y + 12, line, { f: "mono", size: metaSize, fill: C.sub }), "fade");
    }
    y += 12;
  }
  if (p.availability) {
    const badge = pill(0, 0, truncate(p.availability, "semibold", 13, 260), { f: "semibold", size: 13, upper: false, h: 32, fill: PAL.lime, color: PAL.ink, padX: 16 });
    body += anim(badge.markup, "pop", w - P - badge.w, 24);
  }
  const h = Math.max(354, Math.ceil(y + P));
  return { w, h, title, body, decor: mark(w - 161, h / 2) + shapes.grain(w, h, 0.06), bg: C.bg };
}
