/* Mečevi računala protiv računala, za usporedbu razina: node test-mec.js <broj partija> <razina> <razina>. Pokreće ih test.js. */
const assert = require("assert"), B = require("./engine.js");
// cijele partije: uvijek 162 boda, a zaključci računala o tuđim kartama nikad nisu krivi
let maxMs = 0, stats = { deals: 0, fell: 0, forced: 0 };
function match(lv, dealer, at = [10, 10]){
  const S = B.newGame(1001, dealer);
  for(;;){
    const p = S.turn, l = lv[p & 1];
    if(S.phase === "bid") B.bid(S, B.chooseBid(S.hands[p], p, S.first, !B.canPass(S), l, Math.random, at[p & 1]));
    else if(S.phase === "declare") B.declare(S, true);
    else if(S.phase === "play"){
      const V = B.view(S, p), k = B.deduce(V);
      for(let q = 0; q < 4; q++) if(q !== p) for(const c of S.hands[q]) assert(!k.no[q][c] && !k.seen[c] && (k.known[c] < 0 || k.known[c] === q));
      const t0 = performance.now(); B.play(S, B.chooseCard(V, l, 250)); maxMs = Math.max(maxMs, performance.now() - t0);
    }
    else if(S.phase === "trick"){
      B.endTrick(S);
      if(S.done.length === 8){
        assert.strictEqual(S.pts[0] + S.pts[1], 162); assert.strictEqual(new Set(S.done.flat().map(x => x.c)).size, 32);
        assert.strictEqual(S.result.final[0] + S.result.final[1], S.result.raw[0] + S.result.raw[1]);
        stats.deals++; stats.fell += S.result.fell; stats.forced += S.bids.length === 4;
      }
    }
    else if(S.phase === "score") B.nextDeal(S);
    else return S.winner;
  }
}
module.exports = { match };
if(require.main === module){
  const [n, a, b] = process.argv.slice(2).map(Number); let w = 0; for(let i = 0; i < n; i++) w += (i & 1 ? match([b, a], i & 3) === 1 : match([a, b], i & 3) === 0);
  console.log(`razina ${a} protiv ${b}: ${w}/${n} pobjeda | dijeljenja ${stats.deals}, padova ${(100 * stats.fell / stats.deals).toFixed(0)} %, zvano na mus ${(100 * stats.forced / stats.deals).toFixed(0)} %, najsporiji potez ${maxMs.toFixed(0)} ms`);
}
