/* Botovi igraju, a sudac gleda. Pokretanje: node botovi/igraj.js <minuta> [dio=1] [igra=sve|4|3|2|o]
   Na svakoj jezgri radi jedan stol. Rezultat je botovi/rezultat/<dio>-<stol>.json, a node botovi/izvjestaj.js iz njih složi izvještaj. */
const fs = require("fs"), path = require("path"), X = require("./sudac.js"), { B, G } = X, { suit, rank } = B, DIR = path.join(__dirname, "rezultat");
/* Tko što igra: sudac prati Jače (2.5) i Teško (3), gdje botovi ne griješe namjerno. Stol 0 igra brzo, na svim razinama, i traži samo kvarove. */
const PLAN = [["4", 3], ["4", 2.5], ["3", 3], ["", 0], ["4", 3], ["4", 2.5], ["2", 3], ["o", 2.5], ["4", 3], ["4", 2.5], ["3", 2.5], ["o", 3], ["4", 3], ["4", 2.5], ["2", 2.5], ["", 0]], LEVELS = [.5, 1, 1.5, 2, 2.5, 3];
const start = m => m === "4" ? B.newGame([501, 701, 1001][Math.random() * 3 | 0]) : G.newGame(m, [501, 701, 1001][Math.random() * 3 | 0]);

/* Pravila napisana iznova, da ne ponove grešku iz igre. Vraća opis kvara ili "". */
const PT = { a: [0, 0, 14, 10, 20, 3, 4, 11], b: [0, 0, 0, 10, 2, 3, 4, 11] }, UP = { a: [0, 1, 6, 4, 7, 2, 3, 5], b: [0, 1, 2, 6, 3, 4, 5, 7] };
function badCard(S, c){
  const h = S.hands[S.turn], t = S.trump; if(!h.includes(c)) return "baca kartu koju nema"; if(!S.trick.length) return "";
  const led = suit(S.trick[0].c), cut = S.trick.filter(x => suit(x.c) === t).map(x => UP.a[rank(x.c)]), has = h.some(x => suit(x) === led), high = a => a.length ? Math.max(...a) : -1;
  if(has && suit(c) !== led) return "ne odgovara na boju"; if(!has && suit(c) !== t && h.some(x => suit(x) === t)) return "ne siječe, a ima adut";
  if(suit(c) !== led && suit(c) !== t) return ""; if(suit(c) !== t && cut.length) return "";      // presječeno je, pa smije bilo što u boji
  const up = suit(c) === t ? UP.a : UP.b, top = suit(c) === t ? high(cut) : high(S.trick.filter(x => suit(x.c) === led).map(x => UP.b[rank(x.c)]));
  return up[rank(c)] < top && h.some(x => suit(x) === suit(c) && up[rank(x)] > top) ? "ne baca jaču kartu, a ima je" : "";
}
function badDeal(S){
  const r = S.result; if(!r) return ""; const all = S.done.flat().map(x => x.c), sum = a => a.reduce((x, y) => x + y, 0), pt = a => sum(a.map(c => (suit(c) === S.trump ? PT.a : PT.b)[rank(c)])), four = !S.mode, side = p => four ? p & 1 : p, won = r.tricks.map(() => 0);
  if(new Set(all).size !== all.length || all.length !== { 4: 32, 3: 30, 2: 20, o: 32 }[S.mode || 4]) return "karte se ponavljaju ili nedostaju";
  let last = -1; for(const tr of S.done){ const cut = tr.some(x => suit(x.c) === S.trump), s = cut ? S.trump : suit(tr[0].c), u = cut ? UP.a : UP.b, w = tr.filter(x => suit(x.c) === s).reduce((a, b) => u[rank(b.c)] > u[rank(a.c)] ? b : a); last = side(w.p); won[last] += pt(tr.map(x => x.c)); } won[last] += 10;
  if(won.join() !== r.tricks.join()) return `krivo zbrojeni štihovi: ${r.tricks} umjesto ${won}`; const extra = sum(r.decl) + sum(r.bela) + sum(r.tossed || []), swept = r.sweep >= 0;
  const want = sum(won) + extra + (swept ? 90 : 0), n = r.final.length, paid = sum(r.final); if(paid !== want && !(n > 2 && r.fell)) return `podijeljeno je ${paid} bodova umjesto ${want}`;
  const me = side(S.caller), raw = won.map((x, i) => x + r.decl[i] + r.bela[i] + (r.tossed ? r.tossed[i] : 0)), fell = swept ? r.sweep !== me : raw[me] * 2 <= sum(raw); return fell !== r.fell ? "krivo je odlučeno tko je pao" : "";
}

function play(id, minutes, [m, level], only){
  const T = Date.now(), end = T + minutes * 6e4, R = { id, m: only || m, level, games: 0, deals: 0, moves: 0, judged: 0, slow: 0, cases: [], broken: [], faults: [] }, file = path.join(DIR, id + ".json"); let saved = 0;
  const kinds = only ? [only] : ["4", "3", "2", "o"], save = () => { R.sec = Math.round((Date.now() - T) / 1000); fs.writeFileSync(file, JSON.stringify(R)); saved = Date.now(); };
  const lean = S => ({ ...S, history: [], past: [], original: null, result: null }), keep = (a, x) => { if(a.length < 300) a.push(x); };
  while(Date.now() < end){
    const kind = level ? R.m : kinds[Math.random() * kinds.length | 0], ls = Array.from({ length: 4 }, () => level || LEVELS[Math.random() * 6 | 0]); let S = start(kind), a = null, before = null, steps = 0; R.games++;
    try{
      for(;;){
        if(Date.now() > end) break; if(++steps > 9000) throw Error("partija ne završava");
        if(X.over(S)){ R.deals++; const f = badDeal(S); if(f) throw Error(f); if(S.phase === "over") break; X.E(S).nextDeal(S); continue; }
        before = X.copy(S); a = null; if(X.auto(S)) continue;
        const l = ls[S.turn], t = Date.now(); a = X.decide(S, l, level ? 0 : 15); R.slow = Math.max(R.slow, Date.now() - t); R.moves++;
        const f = a.k === "play" ? badCard(S, a.v) : ""; if(f) throw Error(f);
        const rule = l >= 2 ? X.broken(S, a) : "", j = level ? X.judge(S, a, l) : null; if(level && X.options(S, a).length > 1) R.judged++;
        if(j) keep(R.cases, { S: lean(before), l, k: a.k, a: a.v, j, rule }); else if(rule) keep(R.broken, { S: lean(before), l, k: a.k, a: a.v, rule });
        X.act(S, a); if(Date.now() - saved > 3e4) save();
      }
    }catch(e){ keep(R.faults, { S: before && lean(before), what: e.message, at: (e.stack || "").split("\n").slice(1, 4).map(s => s.trim()).join(" < "), a: a && { k: a.k, v: a.v }, l: ls }); }
  }
  save();
}
if(require.main === module){
  const [,, minutes = 1, part = 1, game = "sve", table] = process.argv, only = ["4", "3", "2", "o"].includes(game) ? game : "";
  if(table !== undefined) play(`${part}-${table}`, +minutes, PLAN[((part - 1) * 4 + +table) % PLAN.length], only);
  else { fs.mkdirSync(DIR, { recursive: true }); const n = Math.min(4, require("os").cpus().length); let left = n; for(let i = 0; i < n; i++) require("child_process").fork(__filename, [minutes, part, game, i]).on("exit", c => { if(c) process.exitCode = 1; if(!--left) console.log(`dio ${part}: gotovo`); }); }
}
module.exports = { badCard, badDeal, start };
