import { anim, text, sq, shapes, deco, delayed } from "../render/svg.mjs";
import { truncate, wrap } from "../render/fonts.mjs";
import { accentText, GROUP } from "../render/theme.mjs";
import { W, fmtYM } from "./kit.mjs";

export function tiles({ profile: p }) {
  const sections = [
    ["experience", "Experience", p.experience.map(e => ({
      title: e.role, subtitle: e.company,
      meta: e.start ? fmtYM(e.start) + " – " + fmtYM(e.end) : "",
      detail: (e.highlights || []).filter(Boolean)
    }))],
    ["education", "Education", p.education.map(e => ({
      title: e.school, subtitle: [e.degree, e.gpa && "GPA " + e.gpa].filter(Boolean).join(" · "), meta: e.year,
      detail: (e.highlights || []).filter(Boolean)
    }))],
    ["education", "Certifications", p.certifications.map(c => ({
      title: c.name, subtitle: c.issuer, meta: c.year
    }))]
  ];
  const href = p.socials.find(s => s.icon === "linkedin")?.url || p.cv;
  return sections.filter(([, , rows]) => rows.length).map(([kind, title, rows]) => ({
    key: title.toLowerCase(), slot: "full", group: "career", href,
    alt: [title, ...rows.map(r => [r.title, r.subtitle, r.meta].filter(Boolean).join(" · "))].join(". "),
    draw(t) {
      const w = W.full, accent = accentText(kind, t);
      let b = anim(text(32, 54, title, { f: "display", size: 31, fill: t.text }));
      let y = 80;
      rows.forEach((row, i) => {
        let m = "", dy = 33;
        m += delayed(shapes.circle(21, 26, 6, accent), "pop", 0.15 + i * 0.06);
        if (row.meta) m += text(w - 66, dy, truncate(row.meta, "mono", 12, 203), { f: "mono", size: 12, fill: accent, anchor: "end" });
        for (const line of wrap(row.title, "display", 21, w - (row.meta ? 325 : 110), 2)) {
          m += text(42, dy, line, { f: "display", size: 21, fill: t.text });
          dy += 25;
        }
        if (row.subtitle) {
          m += text(42, dy, truncate(row.subtitle, "semibold", 16, w - 110), { f: "semibold", size: 16, fill: t.muted });
          dy += 23;
        }
        for (const line of row.detail || []) {
          for (const fragment of wrap("• " + line, "regular", 15, w - 120, 3)) {
            m += text(42, dy, fragment, { size: 15, fill: t.muted });
            dy += 21;
          }
        }
        b += anim(sq(0, 0, w - 40, dy, { fill: t.tile }) + m, "rise", 20, y);
        y += dy + 10;
      });
      const decor = deco(shapes.rings(w, 0, 48, GROUP[kind].shape, 3, 14, 2, 0.48), "fade", 0.2);
      return { w, h: y + 10, body: b, decor, title, bg: t.surface, stroke: t.stroke };
    }
  }));
}
