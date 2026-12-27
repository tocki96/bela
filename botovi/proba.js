/* Provjera samog suca: node botovi/proba.js. Sudac koji ništa ne vidi izgledao bi isto kao igra bez greške, pa mu se ovdje podmeću loši potezi. */
const assert = require("assert"), X = require("./sudac.js"), { badCard, badDeal, start } = require("./igraj.js"), { show } = require("./zapis.js"), { B, G } = X, pick = a => a[Math.random() * a.length | 0], RULES = 5, sec = +process.argv[2] || 8;
const c = s => s.split(" ").map(x => "HBPZ".indexOf(x[0]) * 8 + "789TJQKA".indexOf(x[1])), hit = {}, T = Date.now(); let deals = 0;
// neovisna pravila i ona iz igre moraju se složiti za svaku kartu; botovi ne smiju prekršiti nijedan dogovor, a nasumični potezi moraju prekršiti svaki
for(let g = 0; Date.now() - T < sec * 1000 || (Object.keys(hit).length < RULES && Date.now() - T < 4e4); g++){ const S = start(pick(["4", "4", "3", "2", "o"])), wild = g % 40 > 0;      // nasumične partije su brze, pa ih je puno više
  while(S.phase !== "over"){ if(X.over(S)){ deals++; assert.strictEqual(badDeal(S), ""); X.E(S).nextDeal(S); continue; } if(X.auto(S)) continue;
    const ok = S.phase === "play" ? B.legal(S.hands[S.turn], S.trick, S.trump) : null, a = ok && wild ? { k: "play", v: pick(ok) } : X.decide(S, wild ? 1 : 2, 15);
    if(ok){ for(let x = 0; x < 32; x++) assert.strictEqual(badCard(S, x) === "", ok.includes(x), `${B.cardName(x)}: ${badCard(S, x)}`); const r = X.broken(S, a); if(r && wild) hit[r] = (hit[r] || 0) + 1; else if(r) assert.fail(`bot je prekršio dogovor: ${r}\n${show({ S, l: 2, k: a.k, a: a.v, rule: r }, 1)}`); }
    X.act(S, a); } }
assert.strictEqual(Object.keys(hit).length, RULES, "dogovori koje sudac prepoznaje: " + Object.keys(hit).join("; "));
{ const S = B.newGame(1001, 3); B.deal(S); S.scores = [0, 0]; S.hands = [c("HA HT HK P7 P8 Z9"), c("H7 H8 PA PT B7 B8"), c("HJ H9 PK PQ BK BQ"), c("HQ PJ P9 ZA ZT ZK")]; S.talon = [c("Z7 Z8"), c("B9 ZJ"), c("BJ BT"), c("BA ZQ")];
  B.bid(S, 0); for(let i = 0; i < 4; i++) B.declare(S, true); for(const x of c("P7 PT PK P9")) B.play(S, x); B.endTrick(S); assert.strictEqual(S.turn, 1);
  B.play(S, c("PA")[0]); B.play(S, c("PQ")[0]); B.play(S, c("PJ")[0]);      // zadnji sam na štihu, imam osmicu pika: nema izbora, pa sudac šuti
  assert.strictEqual(X.judge(S, { k: "play", v: c("P8")[0] }, 2.5), null); }
{ const S = B.newGame(1001, 0), my = c("HJ H9 HA HT HK B7"), d = B.shuffle([...Array(32).keys()].filter(x => !my.includes(x))); S.hands = [0, 1, 2, 3].map(p => p === 1 ? my : d.splice(0, 6)); S.talon = [0, 1, 2, 3].map(() => d.splice(0, 2));      // pet aduta s dečkom i devetkom
  const j = X.judge(S, { k: "bid", v: -1 }, 2.5); assert(j && j.better === 0, "„dalje” s pet najjačih aduta je loše, a sudac to nije vidio"); assert.strictEqual(X.judge(S, { k: "bid", v: 0 }, 2.5), null, "dobro zvanje ne smije biti sumnjivo"); }
console.log(`sudac: ${deals} dijeljenja, svih ${RULES} dogovora prepoznaje (${Object.values(hit).join(", ")} puta), a loše zvanje razlikuje od dobrog`);
