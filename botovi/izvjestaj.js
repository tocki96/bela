/* Iz botovi/rezultat/*.json složi izvještaj: node botovi/izvjestaj.js [mapa]. Ispisuje Markdown koji se na GitHubu vidi na stranici pokretanja. */
const fs = require("fs"), path = require("path"), { show, type, n1, KIND } = require("./zapis.js"), DIR = process.argv[2] || path.join(__dirname, "rezultat"), EACH = 2, MOST = 30;
const all = fs.readdirSync(DIR, { recursive: true }).filter(f => f.endsWith(".json")).sort().map(f => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8"))), out = [], put = s => out.push(s), sum = (a, f) => a.reduce((s, x) => s + f(x), 0), num = x => Math.round(x).toString().replace(/\B(?=(\d{3})+$)/g, ".");
const watched = all.filter(r => r.level), fast = all.filter(r => !r.level), cases = watched.flatMap(r => r.cases), broken = all.flatMap(r => r.broken).concat(cases.filter(c => c.rule)), faults = all.flatMap(r => r.faults), dealt = {}; for(const r of watched) dealt[r.m] = (dealt[r.m] || 0) + r.deals;
const box = (title, text) => put(`<details><summary>${title}</summary>\n\n\`\`\`\n${text}\n\`\`\`\n</details>\n`);
put(`# Bela ${JSON.parse(fs.readFileSync(path.join(__dirname, "../verzija.json"), "utf8")).v}: što su botovi našli\n`);
put(`| | |\n|---|---|\n| Dijeljenja pod sucem (Jače i Teško) | ${num(sum(watched, r => r.deals))} |\n| Provjerenih odluka | ${num(sum(watched, r => r.judged))} |\n| Brza dijeljenja, samo za kvarove (sve razine) | ${num(sum(fast, r => r.deals))} |\n| **Kvarovi** | **${faults.length}** |\n| **Prekršeni dogovori** | **${broken.length}** |\n| **Sumnjivi potezi** | **${cases.length}** |\n`);
if(faults.length){ put("## Kvarovi\n"); const by = {}; for(const f of faults) (by[f.what] ||= []).push(f); for(const w in by) box(`${w} (${by[w].length}×)`, `${by[w][0].at}\npotez: ${JSON.stringify(by[w][0].a)}\nrazine: ${by[w][0].l}\nstanje: ${JSON.stringify(by[w][0].S)}`); }
let no = 0; if(broken.length){ put("## Prekršeni dogovori\n"); const by = {}; for(const b of broken) (by[b.rule] ||= []).push(b); for(const w in by){ put(`**${w}**: ${by[w].length}×\n`); by[w].slice(0, EACH).forEach(x => box(`#${++no} ${w}`, show(x, no))); } }
if(cases.length){
  const by = {}; for(const c of cases){ const k = c.S.mode || "4", t = type(c); (by[k + t] ||= { k, t, a: [] }).a.push(c); }
  const rows = Object.values(by).map(g => ({ ...g, a: g.a.sort((x, y) => y.j.m - x.j.m), loss: sum(g.a, c => c.j.m) / Math.max(1, dealt[g.k]) })).sort((x, y) => y.loss - x.loss);
  put("## Sumnjivi potezi po vrstama\n\nPoredano prema ukupnoj šteti. „Zbog dogovora” znači da je bot htio nešto drugo ili da mu naše pravilo bolju kartu ne dopušta.\n\n| Igra | Bot | Koliko puta | Na 100 dijeljenja | Prosječna šteta | Zbog dogovora |\n|---|---|--:|--:|--:|--:|");
  for(const g of rows) put(`| ${KIND[g.k]} | ${g.t} | ${g.a.length} | ${n1(100 * g.a.length / Math.max(1, dealt[g.k]))} | ${n1(sum(g.a, c => c.j.m) / g.a.length)} | ${g.a.filter(c => c.j.r).length} |`);
  put("\n## Primjeri\n\nIz svake vrste oni s najvećom štetom.\n"); let left = MOST; for(const g of rows) for(const x of g.a.slice(0, EACH)) if(left-- > 0) box(`#${++no} ${KIND[g.k]}: ${g.t} (${n1(x.j.m)})`, show(x, no));
}
if(!all.length) put("Nema nijednog rezultata: botovi nisu ni počeli igrati.");
console.log(out.join("\n"));
for(const c of cases.slice(0, 400)){ const { hands, talon, up, down, trick, done, pts, won, scores, target, dealer, first, turn, bids, trump, caller, decl, declW, bela, tossed, mode } = c.S; console.error("SLUCAJ " + JSON.stringify({ ...c, S: { hands, talon, up, down, trick, done, pts, won, scores, target, dealer, first, turn, bids, trump, caller, decl, declW, bela, tossed, mode } })); }      // samo u zapis posla, za ponovno mjerenje
