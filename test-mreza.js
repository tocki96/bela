// node test-mreza.js: nekoliko mobitela za istim stolom, svaki s pravim net.js. Veza je ovdje samo u memoriji, a igra (game.js) pojednostavljena.
const assert = require("assert"), vm = require("vm"), fs = require("fs"), { webcrypto } = require("crypto");
const code = ["engine", "solo", "tekst", "inet", "net"].map(f => new vm.Script(fs.readFileSync(`${__dirname}/${f}.js`, "utf8"), { filename: f + ".js" }));
const tables = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), until = async (f, what) => { for(let i = 0; i < 1200; i++){ if(f()) return; await sleep(5); } assert.fail("nije se dogodilo: " + what); };
function phone(name){
  const links = new Map(); let ids = 0, wants = "";
  const P = { name, S: null, on: false, html: "", opt: { names: ["Ti", "Joža", "Barica", "Štef"], nick: name, level: 1 } };
  const c = vm.createContext({ crypto: webcrypto, TextEncoder, TextDecoder, btoa, atob, console, WebSocket: function(){}, setTimeout: (f, ms) => setTimeout(f, ms).unref(), clearTimeout, setInterval: () => 0, clearInterval(){},
    document: { visibilityState: "visible", addEventListener(){}, getElementById: () => null }, navigator: {}, location: { hash: "", pathname: "/", search: "" }, history: { replaceState(){ c.location.hash = ""; } }, addEventListener(){} });
  c.self = c.window = c; code.forEach(s => s.runInContext(c));
  const emit = (...a) => setTimeout(() => c.btEvent(...a), 0), cut = id => { const l = links.get(id); if(!l) return; links.delete(id); l.to.closed(l.id); };
  P.closed = id => { if(links.delete(id)) emit("closed", id, ""); }; P.link = (to, id) => { links.set(++ids, { to, id }); return ids; }; P.msg = (id, t) => { if(links.has(id)) c.btEvent("msg", id, t); };
  Object.assign(c.Inet, { leave(){}, idle: () => true, drop: cut, send(id, t){ const l = links.get(id); if(l) setTimeout(() => l.to.msg(l.id, t), 0); },
    stop(){ wants = ""; for(const k in tables) if(tables[k] === P) delete tables[k]; [...links.keys()].forEach(cut); }, host(k){ this.stop(); tables[k] = P; emit("net", 0, "up"); },
    join(k){ this.stop(); wants = k; emit("net", 0, "up"); (function go(){ if(wants !== k) return; const h = tables[k]; if(!h || h === P) return setTimeout(go, 5); wants = ""; const id = P.link(h, 0); links.get(id).id = h.link(P, id); emit("open", id, ""); })(); } });
  const push = () => c.Net.push(P.S, { says: {}, win: false, fresh: -1, hold: null }), Net = P.Net = c.Net;
  Net.init({ opt: P.opt, save(){}, dialog(h){ P.html = h; }, esc: String, home(){ P.quit(); }, goals: () => "", goal(){}, kinds: { "": ["U četvero"], 3: ["U troje"], 2: ["U dvoje"], o: ["Otvorena bela"] }, score: String, saved: () => null, web: true, toast(){}, resume(){}, mine(){}, act(){},
    playing: () => P.on, begin(s, k){ P.S = k ? c.BelaSolo.newGame(k, 1001) : c.Bela.newGame(1001); P.on = true; push(); }, seats(){ push(); }, take(m, s){ P.S = s; P.on = true; push(); }, state(m){ P.S = m.S; P.on = true; } });
  P.sit = k => { c.location.hash = "#stol=" + k; Net.invited(); Net.click("enter"); }; P.quit = () => { Net.stop(); P.on = false; }; P.at = who => [1, 2, 3].find(p => Net.seat[p] && Net.seat[p].name === who);
  return P;
}
const host = async (P, guests) => { P.Net.click("host"); const k = P.opt.table.code; for(const g of guests){ g.sit(k); await until(() => P.at(g.name), g.name + " sjeda"); } P.Net.click("go", 1001); await until(() => P.on && guests.every(g => g.on), "igra počinje"); return k; };
(async () => {
  // tko izađe, mjesto mu se čuva i računalo ondje igra dobro; kad se poslije igra bez njega, to je mjesto obično
  { const A = phone("Ana"), B = phone("Boris"), C = phone("Cvita"); const k = await host(A, [B, C]); assert.deepStrictEqual([A.at("Boris"), A.at("Cvita")], [2, 1]); assert.deepStrictEqual([1, 2, 3].map(A.Net.kept), [true, true, false]);
    C.quit(); await until(() => !A.Net.seat[1], "Cvita izlazi"); assert(A.Net.kept(1), "mjesto se čuva"); C.sit(k); await until(() => A.at("Cvita") === 1, "Cvita se vraća na svoje mjesto");
    C.quit(); B.quit(); A.quit(); await sleep(700); assert.strictEqual(await host(A, [B]), k); assert.strictEqual(A.at("Boris"), 2); assert.deepStrictEqual([1, 2, 3].map(A.Net.kept), [false, true, false], "Cvita danas više ne igra"); A.quit(); B.quit(); }
  // na mjesto onoga tko je izašao sjeo je drugi, pa je preuzeo i stol: prvi se ipak može vratiti, na slobodno mjesto
  { const A = phone("Ana"), B = phone("Boris"), D = phone("Dino"), k = await host(A, [B]); B.quit(); await until(() => !A.Net.seat[2], "Boris izlazi"); D.sit(k); await until(() => A.at("Dino") === 2 && D.on, "Dino sjeda na njegovo mjesto");
    A.quit(); await until(() => D.Net.role === "host" && D.on, "Dino preuzima stol"); assert.deepStrictEqual([1, 2, 3].map(D.Net.kept), [false, true, false], "čuva se samo Anino mjesto");
    await until(() => tables[k] === D, "stol je otvoren"); B.sit(k); await until(() => B.on || /pun/.test(B.html), "odgovor Borisu"); assert(B.on, "Boris: stol je pun"); A.sit(k); await until(() => A.on && D.at("Ana") && D.at("Ana") !== D.at("Boris"), "Ana se vraća"); }
  console.log("mreža: čuvanje mjesta, povratak i preuzimanje stola"); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
