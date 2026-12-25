// Renders camo.svg: the username filled with the same stripes as the field
// behind it. When the two sets of stripes line up the name disappears; as the
// name's stripes turn and darken, it shows again.
//
// The banner uses no live data, so it is not part of the daily workflow.
// Edit the constants below and run: bun scripts/camo.ts

const LOGIN = "Kameleon21";
const TAGLINE_NAME = "Kamil Rogozinski";
const TAGLINE = ", software engineer in Dublin. Java, Go and TypeScript, mostly tools for the terminal.";

const W = 840;
const FIELD_H = 176;
const H = 214;
const PITCH = 7; // stripe spacing
const BAR = 3; // stripe thickness
const HIDDEN = 28; // angle shared with the field, where the name vanishes
const SHOWN = 118;
const STRIPE = "#17a398";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const stripes = (id: string, animated: boolean) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${PITCH}" height="${PITCH}" patternTransform="rotate(${animated ? SHOWN : HIDDEN})">
<rect class="${animated ? "skinbar" : "bar"}" width="${PITCH}" height="${BAR}"/>${
  animated
    ? `<animateTransform attributeName="patternTransform" type="rotate" dur="12s" repeatCount="indefinite" calcMode="spline" values="${SHOWN};${SHOWN};${HIDDEN};${HIDDEN};${SHOWN}" keyTimes="0;.42;.56;.82;1" keySplines="0 0 1 1;.6 0 .3 1;0 0 1 1;.6 0 .3 1"/>`
    : ""
}</pattern>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(`${LOGIN}: ${TAGLINE_NAME}${TAGLINE}`)}">
<style>
svg{--fg:#1f2328;--muted:#59636e}
@media (prefers-color-scheme:dark){svg{--fg:#e6edf3;--muted:#9198a1}}
.bar{fill:${STRIPE}}
.skinbar{fill:var(--fg);animation:blend 12s infinite}
@keyframes blend{0%,42%{fill:var(--fg);animation-timing-function:cubic-bezier(.6,0,.3,1)}56%,82%{fill:${STRIPE};animation-timing-function:cubic-bezier(.6,0,.3,1)}100%{fill:var(--fg)}}
.word{font-family:"Arial Black","Helvetica Neue",Helvetica,Arial,sans-serif;font-weight:900;font-size:128px}
.line{font:14px "Helvetica Neue",Helvetica,Arial,sans-serif;fill:var(--muted)}
.who{font-weight:600;fill:var(--fg)}
@media (prefers-reduced-motion:reduce){.skinbar{animation:none}}
</style>
<defs>
${stripes("field", false)}
${stripes("skin", true)}
<clipPath id="frame"><rect width="${W}" height="${FIELD_H}" rx="10"/></clipPath>
<text id="w" class="word" x="${W / 2}" y="${FIELD_H / 2 + 45}" text-anchor="middle" textLength="${W - 84}" lengthAdjust="spacingAndGlyphs">${esc(LOGIN)}</text>
<mask id="hole" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${FIELD_H}"><rect width="${W}" height="${FIELD_H}" fill="#fff"/><use href="#w" fill="#000"/></mask>
</defs>
<g clip-path="url(#frame)">
<rect width="${W}" height="${FIELD_H}" fill="url(#field)" mask="url(#hole)"/>
<use href="#w" fill="url(#skin)"/>
</g>
<text class="line" x="2" y="${H - 12}"><tspan class="who">${esc(TAGLINE_NAME)}</tspan>${esc(TAGLINE)}</text>
</svg>
`;

const output = process.argv[2] ?? "camo.svg";
await Bun.write(output, svg);
console.log(`Wrote ${output}`);
