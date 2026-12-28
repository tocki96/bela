/* Sudac: za svaki potez računalnog igrača provjeri je li neki drugi bio bolji i drži li se potez dogovora. Igru ne mijenja, samo je gleda.
   Kako mjeri: zamisli mnogo podjela koje su s tog mjesta moguće, u svakoj odigra oba poteza do kraja dijeljenja pravim računalnim igračima i usporedi bodove.
   Sumnjiv je potez od kojeg je drugi bolji barem WORSE bodova u dva odvojena mjerenja, a to potvrdi i treće, u kojem dalje svi igraju kao na razini Jače. */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "..");
/* Učita dio igre i uz njega otkrije što inače nije dostupno izvana. Izvorne datoteke ostaju kakve jesu. */
function load(f, more, swaps, need){
  let s = fs.readFileSync(path.join(ROOT, f), "utf8"); const m = { exports: {} };
  for(const [a, b] of swaps.concat([["const api = {", `const api = { ${more},`]])){ if(s.split(a).length !== 2) throw Error(`${f}: nema točno jedno „${a.slice(0, 60)}”`); s = s.replace(a, () => b); }
  new Function("module", "exports", "require", s)(m, m.exports, need); return m.exports;
}
/* why: računica bota prije nego što je dogovori promijene. L: karte koje je razmatrao, c: najbolja po računici. */
const TOLD = " if(api.why) api.why(L, L[k]);";
const B = load("engine.js", "sample, fits, hear, rough, ROUGH, peek: false, why: null", [["if(val(i) > val(k)) k = i;\n  const pick =", `if(val(i) > val(k)) k = i;${TOLD}\n  const pick =`],["  if(L.length === 1) return L[0];\n  const ct =", "  if(L.length === 1 && !api.peek) return L[0];\n  const ct ="], ["  const X = LEVEL[level], tell =", "  if(api.peek) return { D, need };\n  const X = LEVEL[level], tell ="]]);
const G = load("solo.js", "sample, hidden, why: null", [["if(val(i) > val(k)) k = i;\n  if(foe", `if(val(i) > val(k)) k = i;${TOLD}\n  if(foe`]], () => B);
const { suit, rank, points, power, best, legal, LEVEL } = B, E = S => S.mode ? G : B, side = (S, p) => S.mode ? p : p & 1, rnd = Math.random;
const FAST = 1, SURE = 2, BEST = 2.5, WORSE = 8;

const cut = a => a.map(x => x.slice());
function copy(S){
  const X = { ...S, hands: cut(S.hands), talon: cut(S.talon), trick: S.trick.slice(), done: S.done.slice(), pts: S.pts.slice(), won: S.won.slice(), scores: S.scores.slice(), bids: S.bids.slice(), decl: S.decl.slice(), history: [], past: [] };
  if(S.tossed) X.tossed = S.tossed.slice(); if(S.moved) X.moved = S.moved.slice(); if(S.up) Object.assign(X, { up: cut(S.up), down: cut(S.down), skip: cut(S.skip) }); return X;
}
/* Jedan korak igre. lvl: razina na mjestu p, ili broj za sve. */
const callFor = (S, p, l) => S.mode ? G.chooseBid(G.view(S, p), l) : B.chooseBid(S.hands[p], p, S.first, !B.canPass(S), l, rnd, undefined, S);
function decide(S, l, ms){
  const p = S.turn;
  if(S.phase === "bid") return { k: "bid", v: callFor(S, p, l) }; if(S.phase === "toss") return { k: "toss", v: G.chooseToss(G.view(S, p), l, ms || 400) };
  let why = null; E(S).why = (L, c) => { why = { L: L.slice(), c }; }; const v = E(S).chooseCard(E(S).view(S, p), l, ms || LEVEL[l].ms || 250); E(S).why = null; return { k: "play", v, why };
}
const act = (S, a) => a.k === "bid" ? E(S).bid(S, a.v) : a.k === "toss" ? G.toss(S, a.v) : E(S).play(S, a.v, true);
/* Ono o čemu računalo ne odlučuje: kupljenje štiha i zvanja. */
function auto(S){
  if(S.phase === "trick") E(S).endTrick(S); else if(S.phase === "declare") E(S).declare(S, true); else if(S.mode === "o" && S.phase === "play" && G.asks(S, S.turn).length) G.meld(S, true); else return false; return true;
}
const over = S => S.phase === "score" || S.phase === "over";
function finish(S, l){ while(!over(S)) auto(S) || act(S, decide(S, l, 15)); return S; }
/* Koliko dijeljenje vrijedi igraču p, u bodovima. U: igra prema rezultatu partije, kao na razini Teško. */
function value(S, p, U){
  const r = S.result; if(!r) return side(S, S.winner) === side(S, p) || S.winner === side(S, p) ? 300 : -300; const f = r.final;
  if(!S.mode){ const v = f[0] - f[1]; return (p & 1 ? -1 : 1) * (U ? U(v, f[0] + f[1] - (r.sweep >= 0 ? 90 : 0)) : v); }
  return f[p] * (1 + 1 / (S.n - 1)) - f.reduce((a, b) => a + b, 0) / (S.n - 1);
}

/* Vraća funkciju koja daje stanje S s nasumičnim, ali mogućim tuđim kartama, kako ih može zamisliti igrač p. */
function imagine(S, p){
  const four = !S.mode, V = E(S).view(S, p), n = S.hands.length;
  if(S.phase === "bid"){
    if(S.mode === "o") return () => Object.assign(copy(S), { down: G.hidden(V, rnd) });
    const D = { no: Array.from({ length: 4 }, () => new Uint8Array(32)), seen: new Uint8Array(32), known: new Int8Array(32).fill(-1) }; for(const c of V.hand) D.seen[c] = 1;
    const need = S.hands.map((_, q) => q === p ? S.talon[p].length : four ? 8 : S.hands[q].length + S.talon[q].length), passed = S.bids.filter(b => b.t < 0).map(b => b.p);
    const VV = { ...V, me: p, n, caller: -1, trump: -1 };
    return () => {
      for(let i = 0; i < 40; i++){
        const h = (four ? B : G).sample(VV, D, need, rnd); if(!h) return null; const X = copy(S);
        X.hands = S.hands.map((x, q) => q === p ? x.slice() : B.shuffle(h[q], rnd).slice(0, 6)); X.talon = S.talon.map((x, q) => q === p ? h[q].filter(c => !S.hands[p].includes(c)) : h[q].filter(c => !X.hands[q].includes(c)));
        if(passed.every(q => Math.max(...[0, 1, 2, 3].map(t => B.rough(X.hands[q], t))) < B.ROUGH || rnd() < .15)) return X;      // tko je rekao „dalje”, vjerojatno nema jaku boju
      }
      return null;
    };
  }
  if(S.mode === "o") return () => Object.assign(copy(S), { down: G.hidden(V, rnd) });
  if(four){
    B.peek = true; let q; try{ q = B.chooseCard(V, FAST); }finally{ B.peek = false; }
    return () => { let h = null, all = 0; for(let j = 0; j < 6; j++){ const x = B.sample(V, q.D, q.need, rnd); if(!x) continue; const w = B.fits(V, x) * B.hear(V, x); all += w; if(!h || rnd() * all < w) h = x; } return h && Object.assign(copy(S), { hands: h }); };
  }
  const toss = S.phase === "toss", D = B.deduce(V); for(const c of V.tossed) D.seen[c] = 1; D.dry = toss ? [] : B.dry(V, q => q); const need = S.hands.map((h, q) => q === p ? 0 : h.length);
  return () => { const h = G.sample(V, D, need, rnd); if(!h) return null; const X = copy(S); X.hands = S.hands.map((x, q) => q === p ? x.slice() : h[q]); if(S.mode === "3" && !toss && S.caller !== p) X.tossed = h[n].slice(0, 2); return X; };
}

/* Usporedi poteze acts s onim koji je odigran (acts[0]). Tko očito nije bolji, ispada; ostali se mjere na sve više podjela. */
function weigh(draw, acts, val, plan, l, gap, plain = val){
  const d = acts.map(() => []), e = acts.map(() => []); let live = acts.map((_, i) => i), n = 0; const mean = a => a.reduce((x, y) => x + y, 0) / a.length, stat = i => { const a = d[i], m = mean(a); return { i, m, se: Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1) / a.length), pts: mean(e[i]) }; };
  for(const goal of plan){
    for(; n < goal; n++){ const X = draw(); if(!X) return null; const v = live.map(i => { const Y = copy(X); act(Y, acts[i]); return finish(Y, l); }); live.forEach((i, k) => { d[i].push(val(v[k]) - val(v[0])); e[i].push(plain(v[k]) - plain(v[0])); }); }
    live = live.filter(i => { if(!i) return true; const x = stat(i); return x.m + 1.5 * x.se > gap; }); if(live.length < 2) return null;
    if(acts.length === 2){ const x = stat(1); if(x.m > 2 * gap && x.m > 4 * x.se) break; }      // već je očito
  }
  return live.slice(1).map(stat).sort((a, b) => b.m - a.m)[0];
}
/* Karte među kojima nema razlike: ista boja, isti bodovi, a između njih nitko drugi nema ništa. */
function twins(S, p){
  const t = S.trump, mine = S.hands[p], gone = new Set(S.done.flat().map(x => x.c));
  return (a, b) => { if(suit(a) !== suit(b) || points(a, t) !== points(b, t)) return false; const [x, y] = [power(a, t), power(b, t)].sort((u, v) => u - v); for(let c = suit(a) * 8; c < suit(a) * 8 + 8; c++) if(power(c, t) > x && power(c, t) < y && !gone.has(c) && !mine.includes(c)) return false; return true; };
}
function distinct(S, p, chosen){ const out = [chosen], same = twins(S, p); for(const c of legal(S.hands[p], S.trick, S.trump)) if(!out.some(x => same(x, c))) out.push(c); return out; }
/* Zašto je bot tako odigrao, a ne bolje: 0 = tako mu je ispalo u računici, 1 = računica je htjela drugu kartu (c), ali ju je dogovor promijenio, 2 = dogovor mu bolju kartu ne dopušta. */
function reason(S, a, better){
  if(a.k !== "play") return { r: 0 }; const w = a.why, same = twins(S, S.turn);
  return !w || !w.L.some(c => same(c, better)) ? { r: 2 } : w.c !== a.v && !same(w.c, a.v) ? { r: 1, c: w.c } : { r: 0 };
}
function options(S, a){
  const p = S.turn;
  if(a.k === "play") return distinct(S, p, a.v).map(v => ({ k: "play", v }));
  if(a.k === "bid") return [a].concat([-1, 0, 1, 2, 3].filter(t => t !== a.v && (t < 0 ? E(S).canPass(S) : S.hands[p].some(c => suit(c) === t))).map(v => ({ k: "bid", v })));
  const h = S.hands[p].filter(c => suit(c) !== S.trump && rank(c) !== 7), all = h.flatMap((x, i) => h.slice(i + 1).map(y => [x, y])).filter(x => x.slice().sort().join() !== a.v.slice().sort().join()); return [a].concat(B.shuffle(all, rnd).slice(0, 12).map(v => ({ k: "toss", v })));
}
/* a: što je računalo odlučilo u stanju S. Vraća null ako je u redu, inače { better, m, se, pts, real, r }.
   m: koliko je drugi potez bolji (opreznija od dvije zadnje mjere, both), pts: isto u bodovima toga dijeljenja (na Teškom se m gleda prema rezultatu partije), real: s pravim kartama za stolom. */
function judge(S, a, l){
  const p = S.turn, acts = options(S, a); if(acts.length < 2) return null;
  const U = l === 3 && !S.mode ? B.worth(S.scores, S.target) : null, val = X => value(X, p, U), plain = X => value(X, p, null), draw = imagine(S, p);
  const x = weigh(draw, acts, val, [14, 40, 110, 260], FAST, 4); if(!x || x.m < 6 || x.m < 2.5 * x.se) return null; const two = [a, acts[x.i]];
  const y = weigh(draw, two, val, [60, 240], SURE, 4, plain); if(!y || y.m < WORSE || y.m < 3 * y.se) return null;
  const z = weigh(draw, two, val, [24, 96], BEST, 3, plain); if(!z || z.m < .75 * WORSE || z.m < 1.5 * z.se) return null;
  const real = weigh(() => copy(S), two, plain, [8], SURE, -1e9), low = y.m < z.m ? y : z;
  return { better: acts[x.i].v, m: low.m, pts: low.pts, both: [y, z].map(q => [q.m, q.se]), real: real.pts, ...reason(S, a, acts[x.i].v) };
}

/* Dogovori s vlasnikom igre, napisani iznova prema tekstu pravila, da ne ponove eventualnu grešku iz igre. Vraća naziv prekršenog. */
function broken(S, a){
  if(a.k !== "play" || S.mode === "o") return ""; const p = S.turn, c = a.v, t = S.trump, h = S.hands[p], isT = suit(c) === t, foe = side(S, p) !== side(S, S.caller), V = E(S).view(S, p), n = S.hands.length;
  const had = new Set(h.concat(S.done.flat().filter(x => x.p === p).map(x => x.c))), J = t * 8 + 4, N = t * 8 + 2, A = t * 8 + 7, big = [J, N, A].filter(x => had.has(x)).length, led = S.done.some(tr => suit(tr[0].c) === t), other = h.some(x => suit(x) !== t);
  if(!S.trick.length){
    const D = B.deduce(V); for(const x of S.caller === p && S.tossed || []) D.seen[x] = 1; const others = [...Array(n).keys()].filter(q => q !== p), left = B.foeTrumps(V, D, others), boss = ![...Array(8).keys()].some(r => { const x = t * 8 + r; return !D.seen[x] && power(x, t) > power(c, t); });
    const run = h.filter(x => rank(x) === 7 && suit(x) !== t && had.has(x - 1) && had.has(x - 2));
    if(isT && foe && other && left && big < 2 && !(led && boss)) return "protivnik zvača vodi adut";
    if(isT && !foe && p !== S.caller && other && left && S.bids.length === 4 && !led && big < 3 && !V.shown.some(s => s.p === S.caller && s.cards.includes(J))) return "zvaču na musu izbija adute";
    if(c === N && !foe && p !== S.caller && !led && !D.seen[J] && !V.shown.some(s => s.cards.includes(J)) && h.filter(x => suit(x) === t).length > 1) return "partner vodi devetku, a ne zna se tko ima dečka";
    const mine = h.filter(x => suit(x) === t), top = mine.some(m => ![...Array(8).keys()].some(r => { const x = t * 8 + r; return !D.seen[x] && power(x, t) > power(m, t); }));
    const cut = s => !foe && left && (mine.length > 2 || top) && [...Array(8).keys()].filter(r => !D.seen[s * 8 + r] && others.some(q => side(S, q) !== side(S, p) && !D.no[q][s * 8 + r] && (D.known[s * 8 + r] < 0 || D.known[s * 8 + r] === q))).length < 2;      // te boje kod protivnika gotovo nema, pa bi asa sjekli: odlučuje procjena
    if(!S.done.length && run.length && !run.includes(c) && !run.some(x => cut(suit(x)))) return "ima niz do asa, a ne igra asa";
  } else {
    const l0 = suit(S.trick[0].c), b = best(S.trick, t), same = h.filter(x => suit(x) === l0), enemy = S.mode === "3" && p !== S.caller ? b.p === S.caller : side(S, b.p) !== side(S, p);
    if(l0 !== t && suit(b.c) === t && enemy && same.length && power(c, t) > Math.min(...same.map(x => power(x, t)))) return "na presječen štih baca više nego što mora";
  }
  return "";
}

module.exports = { B, G, E, side, copy, decide, act, auto, over, finish, judge, broken, value, imagine, weigh, options, reason };
