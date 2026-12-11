// Builds the images of the profile README from the AddedSugar design tokens.
// Text stays in the README as real Markdown; images only carry what text can't:
// the printed name and portrait, the framed project covers, the technology logos.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import * as icons from "simple-icons";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root));
const write = (path, svg) => {
  mkdirSync(new URL(path.replace(/[^/]+$/, ""), root), { recursive: true });
  writeFileSync(new URL(path, root), svg.replace(/\n\s*/g, ""));
};
const dataUri = (path, type) => `data:${type};base64,${read(path).toString("base64")}`;

// Tokens of the "Riso" world (AddedSugar DESIGN.md): paper, black ink, two inks.
const ink = { paper: "#F2F0EA", paper2: "#E9E6DD", black: "#1A1A1A", rule: "#CFCBC0", blue: "#2F52A8", pink: "#E0308F" };

// Paper grain, laid over the whole sheet like on the site.
const grain = `<filter id="grain" x="0" y="0" width="100%" height="100%">
  <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/>
  <feColorMatrix values="0 0 0 0 .1  0 0 0 0 .1  0 0 0 0 .08  0 0 0 .08 0"/>
  <feComposite in2="SourceGraphic" operator="in"/>
</filter>`;

// 1. Header: the name in two inks, the halftone portrait.
{
  const [w, h] = [1200, 460];
  const font = dataUri("src/fonts/bricolage-grotesque-latin.woff2", "font/woff2");
  const portrait = dataUri("src/images/portrait.webp", "image/webp");
  const name = (y, text, fill) =>
    `<text x="64" y="${y}" font-size="148" font-weight="800" letter-spacing="-5" fill="${fill}">${text}</text>`;
  write("assets/header.svg", `
    <svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Manu Puyuelo">
      <title>Manu Puyuelo</title>
      <defs><style>@font-face{font-family:Bricolage;src:url(${font}) format("woff2");font-weight:200 800}
        text{font-family:Bricolage,Arial,sans-serif}</style>${grain}
        <clipPath id="sheet"><rect width="${w}" height="${h}" rx="20"/></clipPath></defs>
      <g clip-path="url(#sheet)">
        <rect width="${w}" height="${h}" fill="${ink.paper}"/>
        <image href="${portrait}" x="${w - 470}" y="10" width="460" height="460"/>
        ${name(212, "Manu", ink.pink)}
        ${name(352, "Puyuelo", ink.blue)}
        <rect width="${w}" height="${h}" fill="${ink.paper}" filter="url(#grain)"/>
      </g>
    </svg>`);
}

// 2. Project covers, framed like on the site: a blue rule, 10 px of paper, the image in 16:10.
// Where each cover is anchored when cropped to 2:1: keep the screens' headings in view.
const anchor = { choose: "xMidYMin", ourson: "xMidYMin", inverties: "xMidYMid" };
for (const slug of ["choose", "ourson", "inverties"]) {
  const [w, h, pad] = [1200, 540, 14]; // 20:9, wider than the site's 16:10 so the page stays scannable
  const cover = dataUri(`src/images/${slug}.webp`, "image/webp");
  write(`assets/covers/${slug}.svg`, `
    <svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <defs><clipPath id="img"><rect x="${pad}" y="${pad}" width="${w - 2 * pad}" height="${h - 2 * pad}" rx="4"/></clipPath></defs>
      <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="8" fill="${ink.paper2}" stroke="${ink.blue}" stroke-width="2"/>
      <image href="${cover}" x="${pad}" y="${pad}" width="${w - 2 * pad}" height="${h - 2 * pad}" preserveAspectRatio="${anchor[slug]} slice" clip-path="url(#img)"/>
    </svg>`);
}

// 3. Technologies, as the chips of the site: a white pill, the brand logo, the name.
//    The ones the site puts forward (CARTES_TECHNOS), in the same order.
//    One image for wide screens, one for phones, so the chips keep a readable size.
const tech = [
  ["TypeScript", icons.siTypescript], ["React", { ...icons.siReact, hex: "087EA4" }],
  ["React Native", { ...icons.siReact, hex: "087EA4" }], ["Next.js", icons.siNextdotjs],
  ["Node.js", icons.siNodedotjs], ["GraphQL", icons.siGraphql], ["PostgreSQL", icons.siPostgresql],
  ["Claude", icons.siClaude], ["Gemini", icons.siGooglegemini], ["Langfuse", null],
  ["WordPress", icons.siWordpress], ["Shopify", icons.siShopify],
];
// Approximate advance widths of Bricolage Grotesque bold, in em; textLength then fits the text exactly.
const advance = (c) => /[il.,'| ]/.test(c) ? 0.27 : /[fjtr]/.test(c) ? 0.38 : /[mw]/.test(c) ? 0.86
  : /[MW]/.test(c) ? 0.92 : /[A-Z]/.test(c) ? 0.66 : 0.56;
const textWidth = (text, size) => [...text].reduce((sum, c) => sum + advance(c), 0) * size;
const chips = (file, width, size) => {
  const font = dataUri("src/fonts/bricolage-grotesque-latin.woff2", "font/woff2");
  const [h, gap, padX, logo] = [size * 2.3, size * 0.5, size * 0.75, size * 1.05];
  let [x, y, out] = [0, 0, ""];
  for (const [name, icon] of tech) {
    const tw = textWidth(name, size), w = padX * 2 + tw + (icon ? logo + size * 0.45 : 0);
    if (x + w > width) { x = 0; y += h + gap; }
    const tx = x + padX + (icon ? logo + size * 0.45 : 0);
    out += `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="${h / 2}" fill="#fff" stroke="${ink.rule}" stroke-width="1.5"/>`;
    if (icon) out += `<svg x="${x + padX}" y="${y + (h - logo) / 2}" width="${logo}" height="${logo}" viewBox="0 0 24 24"><path fill="#${icon.hex}" d="${icon.path}"/></svg>`;
    out += `<text x="${tx}" y="${y + h / 2 + size * 0.36}" font-size="${size}" font-weight="700" textLength="${tw}" lengthAdjust="spacingAndGlyphs" fill="${ink.black}">${name}</text>`;
    x += w + gap;
  }
  const total = y + h;
  write(file, `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${total}" viewBox="0 0 ${width} ${total}" role="img" aria-label="${tech.map(([n]) => n).join(", ")}">
      <title>${tech.map(([n]) => n).join(", ")}</title>
      <defs><style>@font-face{font-family:Bricolage;src:url(${font}) format("woff2");font-weight:200 800}
        text{font-family:Bricolage,Arial,sans-serif}</style></defs>${out}
    </svg>`);
};
chips("assets/tech.svg", 1200, 22);
chips("assets/tech-mobile.svg", 560, 22);
// 4. Rule between projects: the site's hairline (filet), lighter than GitHub's thick <hr>.
write("assets/rule.svg", `
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="24" viewBox="0 0 1200 24" preserveAspectRatio="none">
    <line x1="0" x2="1200" y1="12" y2="12" stroke="${ink.rule}" stroke-width="2"/>
  </svg>`);
console.log("assets built");
