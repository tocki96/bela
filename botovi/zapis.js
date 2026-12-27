/* Kako se sumnjiv potez ispiše da ga razumije svatko tko igra belu. Igrači nemaju imena, nego mjesta u odnosu na onoga čiji se potez gleda. */
const { B } = require("./sudac.js"), { suit, rank, best, power } = B;
const KIND = { 4: "u četvero", 3: "u troje", 2: "u dvoje", o: "otvorena bela" }, TOP = ["7", "8", "9", "10", "dečko", "baba", "kralj", "as"], NAME = ["herc", "bundeva", "pik", "žir"], CALL = ["herc", "bundevu", "pik", "žir"];
const card = c => `${NAME[suit(c)]} ${TOP[rank(c)]}`, list = a => a.map(card).join(", ");
const cards = (h, t) => h.length ? [0, 1, 2, 3].filter(s => h.some(c => suit(c) === s)).sort((a, b) => (b === t) - (a === t) || a - b).map(s => `${NAME[s]}${s === t ? " (adut)" : ""}: ${h.filter(c => suit(c) === s).sort((a, b) => a - b).map(c => TOP[rank(c)]).join(", ")}`).join("; ") : "nema karata";
const names = (S, me) => { const n = S.hands.length, w = n === 4 ? ["bot", "desni", "partner", "lijevi"] : n === 3 ? ["bot", "desni", "lijevi"] : ["bot", "protivnik"]; return p => w[(p - me + n) % n]; };
const said = v => v < 0 ? "dalje" : "zove " + CALL[v];
const n1 = x => (Math.round(x * 10) / 10).toString().replace(".", ",");
/* x: { v, l, S, k, a, j, rule }. S je stanje prije poteza, sa svim kartama. */
function show(x, no){
  const { S, j } = x, me = S.turn, who = names(S, me), t = S.trump, out = [], put = s => out.push(s), n = S.hands.length;
  put(`#${no} | ${KIND[S.mode || 4]}, razina ${x.l === 3 ? "Teško" : "Jače"} | ${x.k === "bid" ? "zvanje aduta" : x.k === "toss" ? "odbacivanje" : `${S.done.length + 1}. štih`}`);
  put(x.k === "bid" ? x.a < 0 ? "Bot je rekao „dalje”." : `Bot je zvao ${CALL[x.a]}.` : `Bot je ${x.k === "toss" ? "odbacio" : "bacio"}: ${x.k === "toss" ? list(x.a) : card(x.a)}.`);
  if(j){
    const b = j.better; put(`Bolje: ${x.k === "bid" ? b < 0 ? "reći „dalje”" : "zvati " + CALL[b] : x.k === "toss" ? list(b) : card(b)}, u prosjeku za ${n1(j.pts)} bodova${Math.abs(j.m - j.pts) > .3 * Math.abs(j.pts) + 3 ? `, a prema rezultatu partije to vrijedi kao ${n1(j.m)}` : ""}. (Mjerenja: ${j.both.map(([m, se]) => `${n1(m)} ±${n1(2 * se)}`).join(" i ")}.)`);
    put(`S kartama koje su stvarno bile na stolu: ${Math.abs(j.real) < .5 ? "svejedno" : (j.real > 0 ? "bolje za " : "lošije za ") + n1(Math.abs(j.real))}.`);
    put(`Razlog: ${j.r === 2 ? "dogovor mu bolju kartu ne dopušta" : j.r ? `dogovor, jer je njegova računica htjela ${card(j.c)}` : "tako mu je ispalo u računici"}.`);
  }
  if(x.rule) put(`Prekršen dogovor: ${x.rule}.`);
  put(`Rezultat partije: ${S.mode ? S.scores.map((s, p) => `${who(p)} ${s}`).join(", ") : `mi ${S.scores[me & 1]}, oni ${S.scores[1 - (me & 1)]}`}, igra se do ${S.target}. Miješao je ${who(S.dealer)}.`);
  if(S.bids.length) put("Zvanje: " + S.bids.map(b => `${who(b.p)} ${said(b.t)}`).join(", ") + (t >= 0 && S.bids.length === n ? " (na mus)" : "") + ".");
  const decl = S.phase === "bid" || S.mode === "o" ? [] : S.decl.map((d, p) => d.length && S.declW >= 0 && (S.mode ? p === S.declW : (p & 1) === (S.declW & 1)) ? `${who(p)} ${d.map(y => `${y.v} (${list(y.cards)})`).join(" i ")}` : "").filter(Boolean); if(decl.length) put("Zvanja: " + decl.join(", ") + ".");
  if(x.k !== "bid") put(`Bodovi u štihovima: ${S.mode ? S.pts.map((s, p) => `${who(p)} ${s}`).join(", ") : `mi ${S.pts[me & 1]}, oni ${S.pts[1 - (me & 1)]}`}.`);
  S.done.forEach((tr, i) => put(`  ${i + 1}. štih: ${tr.map(y => `${who(y.p)} ${card(y.c)}`).join(", ")} → nosi ${who(best(tr, t).p)}`));
  if(x.k === "play") put(S.trick.length ? "Na stolu: " + S.trick.map(y => `${who(y.p)} ${card(y.c)}`).join(", ") + "." : "Bot počinje štih.");
  for(let i = 0; i < n; i++){ const p = (me + i) % n; put(`${i ? "  " + who(p) + " (bot to ne vidi)" : "Bot ima"}: ${cards(S.hands[p], t)}${S.talon[p] && S.talon[p].length ? ` | još ne vidi: ${list(S.talon[p])}` : ""}${S.mode === "o" ? ` | skriveno ispod: ${list(S.down[p].filter(c => c >= 0))}` : ""}`); }
  return out.join("\n");
}
/* Vrsta sumnjivog poteza, da se slični mogu zbrojiti. */
function type({ S, k, a, j }){
  if(k === "bid") return a < 0 ? "kaže „dalje”, a bolje je zvati" : j.better < 0 ? "zove, a bolje je reći „dalje”" : "zove krivu boju"; if(k === "toss") return "odbacuje krive karte";
  const t = S.trump, b = j.better, x = suit(a) === t, y = suit(b) === t;
  if(S.trick.length) return suit(a) !== suit(b) ? "ne može odgovoriti na boju i baca krivu" : power(a, t) > power(b, t) ? "baca jaču kartu nego što treba" : "baca slabiju kartu nego što treba";
  return x && y ? "vuče adut, ali krivi" : x ? "vuče adut, a bolje je povesti drugu boju" : y ? "vodi drugu boju, a bolje je povući adut" : suit(a) === suit(b) ? "vodi dobru boju, ali krivu kartu" : "vodi krivu boju";
}
module.exports = { show, type, card, n1, KIND };
