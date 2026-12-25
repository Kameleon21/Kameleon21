// Renders shelf.svg: every public repo as a book on one shelf, oldest on the
// left. Spine width follows commit count, height follows repo size, and the
// cloth colour is the primary language.
//
// Usage: GITHUB_TOKEN=... GH_LOGIN=Kameleon21 bun scripts/shelf.ts [output]

const login = process.env.GH_LOGIN ?? "Kameleon21";
const token = process.env.GITHUB_TOKEN;
const output = process.argv[2] ?? "shelf.svg";
if (!token) throw new Error("GITHUB_TOKEN is required");

type Book = {
  name: string;
  language: string | null;
  createdAt: string;
  pushedAt: string;
  stars: number;
  kb: number;
  commits: number;
};

async function fetchBooks(): Promise<Book[]> {
  const query = `query($login:String!){ user(login:$login){ repositories(first:100, privacy:PUBLIC, ownerAffiliations:OWNER, isFork:false){ nodes{ name createdAt pushedAt stargazerCount diskUsage primaryLanguage{name} defaultBranchRef{target{... on Commit{history{totalCount}}}} } } } }`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: `bearer ${token}`, "content-type": "application/json", "user-agent": "profile-shelf" },
    body: JSON.stringify({ query, variables: { login } }),
  });
  const json: any = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API failed: ${JSON.stringify(json.errors ?? json)}`);
  return json.data.user.repositories.nodes
    .filter((r: any) => r.name.toLowerCase() !== login.toLowerCase())
    .map((r: any) => ({
      name: r.name,
      language: r.primaryLanguage?.name ?? null,
      createdAt: r.createdAt,
      pushedAt: r.pushedAt ?? r.createdAt,
      stars: r.stargazerCount,
      kb: r.diskUsage ?? 0,
      commits: r.defaultBranchRef?.target?.history?.totalCount ?? 0,
    }));
}

const W = 840;
const LEFT = 24;
const RIGHT = W - 24;
const BASE = 212; // top of the plank
const H = 300;
const GAP = 1.5;
const LEAN_ROOM = 26;

// [cloth, ink] per language. Anything not listed gets the grey cloth.
const CLOTH: Record<string, [string, string]> = {
  HTML: ["#d4613a", "#fff4e0"],
  CSS: ["#3f73b8", "#fff4e0"],
  JavaScript: ["#e2b33b", "#2a2118"],
  Java: ["#8a2f3a", "#fff4e0"],
  Kotlin: ["#7a52a6", "#fff4e0"],
  Python: ["#2f6f8f", "#fff4e0"],
  Astro: ["#dc5580", "#fff4e0"],
  TypeScript: ["#27477d", "#fff4e0"],
  Go: ["#1fa59e", "#10201e"],
  Ruby: ["#b3272c", "#fff4e0"],
  Swift: ["#e8743b", "#2a2118"],
  Rust: ["#6b4a3a", "#fff4e0"],
  Shell: ["#5f7a3a", "#fff4e0"],
  Lua: ["#3a3f8f", "#fff4e0"],
};
const OTHER: [string, string] = ["#b7b2a6", "#2a2118"];
const clothFor = (language: string | null) => (language && CLOTH[language]) || OTHER;

const r1 = (n: number) => Math.round(n * 10) / 10;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function spine(b: Book, w: number, h: number): string {
  const [cloth, ink] = clothFor(b.language);
  const seed = hash(b.name);
  const title = b.name.replace(/[-_]/g, " ");
  const parts = [
    `<rect width="${r1(w)}" height="${h}" rx="1.6" fill="${cloth}"/>`,
    `<rect width="${r1(Math.min(2.2, w * 0.14))}" height="${h}" rx="1" fill="#000" opacity=".16"/>`,
  ];
  if (w < 13) {
    // Too thin for a title: a stapled pamphlet.
    parts.push(`<path d="M${r1(w / 2)},${r1(h * 0.3)}v5M${r1(w / 2)},${r1(h * 0.66)}v5" stroke="${ink}" stroke-width="1" opacity=".7"/>`);
  } else {
    const style = seed % 3;
    const top = style === 2 ? 30 : 14;
    if (style === 0) {
      parts.push(`<path d="M0,8.5H${r1(w)}M0,${h - 8.5}H${r1(w)}" stroke="${ink}" stroke-width="1" opacity=".75"/>`);
      parts.push(`<path d="M0,11.5H${r1(w)}M0,${h - 11.5}H${r1(w)}" stroke="${ink}" stroke-width=".5" opacity=".75"/>`);
    } else if (style === 1) {
      parts.push(`<rect y="${h - 22}" width="${r1(w)}" height="10" fill="${ink}" opacity=".8"/>`);
    } else {
      parts.push(`<rect width="${r1(w)}" height="22" fill="#000" opacity=".22"/>`);
      parts.push(`<circle cx="${r1(w / 2)}" cy="11" r="${r1(Math.min(3, w * 0.14))}" fill="${ink}" opacity=".85"/>`);
    }
    const room = h - top - (style === 1 ? 30 : 18);
    const size = Math.min(14, Math.max(8, w * 0.44), room / (title.length * 0.57));
    parts.push(
      `<text transform="translate(${r1(w / 2)} ${top}) rotate(90)" font-size="${r1(size)}" fill="${ink}" class="${seed % 2 ? "sa" : "se"}" dy="${r1(size * 0.34)}">${esc(title)}</text>`,
    );
  }
  if (b.stars > 0) {
    parts.push(`<path class="ribbon" d="M${r1(w * 0.68)},-1h5v${15 + Math.min(10, b.stars)}l-2.5,-3l-2.5,3z"/>`);
  }
  return parts.join("");
}

function render(all: Book[]): string {
  const books = [...all].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  if (!books.length) throw new Error(`No public repositories found for ${login}`);
  const newest = [...books].sort((a, b) => b.pushedAt.localeCompare(a.pushedAt))[0]!;

  const rawW = books.map((b) => 9 + 3.1 * Math.sqrt(b.commits));
  const fit = (RIGHT - LEFT - LEAN_ROOM - GAP * books.length) / rawW.reduce((a, b) => a + b, 0);
  const scale = Math.min(fit, 1.6);

  let x = LEFT;
  let lastYear = "";
  let lastLabelX = -99;
  let lastLow = false;
  const spines: string[] = [];
  const years: string[] = [];
  const seen: string[] = [];

  books.forEach((b, i) => {
    const w = rawW[i]! * scale;
    const h = Math.round(108 + 17 * Math.log10(Math.max(10, b.kb)) + (hash(b.name) % 9));
    const pull = b === newest ? ` class="pull" style="transform-origin:0px ${h}px"` : "";
    spines.push(`<g transform="translate(${r1(x)} ${BASE - h})"><g${pull}>${spine(b, w, h)}</g></g>`);

    const year = b.createdAt.slice(0, 4);
    if (year !== lastYear) {
      // Drop a label to a second row when it would run into the one before it.
      const low = x - lastLabelX < 42 && !lastLow;
      years.push(
        `<path class="tick" d="M${r1(x)},${BASE + 10}v${low ? 19 : 6}"/><text class="yr" x="${r1(x + 4)}" y="${BASE + (low ? 34 : 21)}">${year}</text>`,
      );
      lastYear = year;
      lastLabelX = x;
      lastLow = low;
    }
    const key = b.language && CLOTH[b.language] ? b.language : "Other";
    if (!seen.includes(key)) seen.push(key);
    x += w + GAP;
  });

  // The README itself leans on the end of the row.
  const leanH = 150;
  const leaning = `<g transform="translate(${r1(x + 2)} ${BASE - leanH}) rotate(8 0 ${leanH})"><rect width="15" height="${leanH}" rx="1.6" fill="#e9e2d0"/><rect width="2" height="${leanH}" fill="#000" opacity=".14"/><text transform="translate(7.5 12) rotate(90)" font-size="8.5" fill="#2a2118" class="sa" dy="3">README</text></g>`;

  // Key: one swatch per language, in the order they first appear on the shelf.
  const languages = [...seen.filter((l) => l !== "Other"), ...(seen.includes("Other") ? ["Other"] : [])];
  let kx = LEFT;
  const key = languages
    .map((l) => {
      const [cloth] = l === "Other" ? OTHER : CLOTH[l]!;
      const item = `<rect x="${r1(kx)}" y="${H - 21}" width="10" height="10" rx="2" fill="${cloth}"/><text class="key" x="${r1(kx + 15)}" y="${H - 12}">${esc(l)}</text>`;
      kx += 15 + l.length * 5.9 + 18;
      return item;
    })
    .join("");

  const first = books[0]!.createdAt.slice(0, 4);
  const plankX = LEFT - 10;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(`A bookshelf of ${login}'s ${books.length} public repositories in the order they were started, ${first} to today`)}">
<style>
svg{--fg:#1f2328;--muted:#59636e;--wood:#8a6747;--woodlo:#6d5037}
@media (prefers-color-scheme:dark){svg{--fg:#e6edf3;--muted:#9198a1;--wood:#7a5c41;--woodlo:#5c432e}}
.se{font-family:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;font-weight:700;letter-spacing:.2px}
.sa{font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;font-weight:600;letter-spacing:.3px}
.yr,.key{font:11px "Helvetica Neue",Helvetica,Arial,sans-serif;fill:var(--muted)}
.cap{font:12.5px "Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;fill:var(--muted)}
.capname{font-weight:700;fill:var(--fg)}
.tick{stroke:var(--muted);stroke-width:1}
.ribbon{fill:#c9a227}
.pull{animation:pull 9s ease-in-out infinite}
@keyframes pull{0%,55%,100%{transform:rotate(0)}65%,88%{transform:rotate(-5deg)}}
@media (prefers-reduced-motion:reduce){.pull{animation:none}}
</style>
${spines.join("\n")}
${leaning}
<rect x="${plankX}" y="${BASE}" width="${W - 2 * plankX}" height="7" rx="1.5" fill="var(--wood)"/>
<rect x="${plankX}" y="${BASE + 5}" width="${W - 2 * plankX}" height="2.5" rx="1" fill="var(--woodlo)"/>
${years.join("")}
<text class="cap" x="${LEFT}" y="${H - 34}"><tspan class="capname">${esc(login)}</tspan>, everything public since ${first}. A thicker spine has more commits, a taller one more code.</text>
${key}
</svg>
`;
}

await Bun.write(output, render(await fetchBooks()));
console.log(`Wrote ${output}`);
