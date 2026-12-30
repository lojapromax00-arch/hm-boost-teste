// Quatro partidas: o app tem de dizer quem tomou a frente do jogo, nao confundir com o Alt+Tab, e nao chamar menu longo de imagem parada.
import fs from "node:fs"; import { spawn } from "node:child_process"; import path from "node:path";
const FORA = "C:/hmteste/saida/app/"; fs.mkdirSync(FORA, { recursive: true });
const log = (...a) => { const t = a.map((x) => typeof x === "string" ? x : JSON.stringify(x)).join(" "); console.log(t); fs.appendFileSync(FORA + "log.txt", t + "\n"); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let alvo; for (let i = 0; i < 60 && !alvo; i++) { try { const l = await (await fetch("http://127.0.0.1:9222/json")).json(); alvo = l.find((x) => x.type === "page" && !/overlay/.test(x.url + x.title)); } catch {} if (!alvo) await espera(1000); }
if (!alvo) { log("RUIM a janela do app não respondeu"); process.exit(1); }
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); let n = 0; const fila = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { fila.get(m.id)?.(m); fila.delete(m.id); } };
const inv = (c, a = {}) => Promise.race([new Promise((r) => { fila.set(++n, (m) => r(m.result?.result?.value)); ws.send(JSON.stringify({ id: n, method: "Runtime.evaluate", params: { awaitPromise: true, returnByValue: true, expression: `window.__TAURI_INTERNALS__.invoke(${JSON.stringify(c)}, ${JSON.stringify(a)}).catch((e) => ({ ERRO: String(e?.message ?? e) }))` } })); }), espera(60000).then(() => null)]);
await espera(6000); log("info", await inv("info"));
const JOGO = "C:/Program Files (x86)/Steam/steamapps/common/HM Teste/hmteste.exe", Q = "C:/hmteste/quadros.exe", P = "C:/hmteste/foco.exe";
const vai = (exe, args, saida) => { const p = spawn(exe, args, { stdio: ["ignore", saida ? fs.openSync(saida, "w") : "ignore", "ignore"] }); p.on("error", (e) => log("RUIM", exe, e.message)); return p; };
const arq = (n) => `C:\\hmteste\\saida\\app\\${n}`;
let antes = (await inv("partidas"))?.partidas?.[0]?.quando, ruim = 0;
const confere = (nome, ok, visto) => { if (!ok) ruim++; log(ok ? "OK  " : "RUIM", nome, visto); };
// nome, cenario do jogo, quantas vezes o outro programa toma a frente
for (const [nome, cen, vezes] of (process.env.PARTIDAS || "ladrao,alt-tab,poucas,menu,sem-menu,menu-lento").split(",").map((n) => ({ ladrao: [n, 0, 17], "alt-tab": [n, 2, 0], poucas: [n, 0, 3], menu: [n, 7, 0], "sem-menu": [n, 8, 0], "menu-lento": [n, 9, 0] })[n])) {
  log("PARTIDA", nome, new Date().toISOString());
  const outra = cen === 2 ? vai(Q, ["janela"]) : null; await espera(2500);
  const jogo = vai(JOGO, ["175", String(cen), arq(nome + "-jogo.csv")]); const acabou = new Promise((r) => jogo.on("exit", r));
  // O jogo trava de proposito aos 45 s e a cada 7 s: o outro programa toma a frente meio segundo depois do comeco da travada.
  if (vezes) vai(P, ["pisca", "45500", String(vezes)], FORA + nome + "-pisca.txt");
  await espera(1500); const olha = vai(P, ["vigia", "165", String(jogo.pid), arq(nome + "-vigia.txt"), arq(nome + "-trocas.txt")]);
  log("jogo saiu com", await acabou); olha.kill();
  let u; for (let i = 0; i < 16; i++) { await espera(4000); u = (await inv("partidas"))?.partidas?.[0]; if (u && u.quando !== antes) break; u = null; }
  outra?.kill(); if (!u) { confere(nome, false, "sem relatorio"); continue; }
  antes = u.quando; fs.writeFileSync(FORA + nome + "-app.json", JSON.stringify(u)); const t = u.travadinhas?.tomou;
  log("app", { s: u.duracao_s, frente: u.na_frente_s, fps: u.fps, paradas: u.paradas, trav: u.travadinhas });
  confere(nome + ": mediu quem toma a frente", !!t, t);
  if (nome === "ladrao") confere("diz o nome certo", t?.destacou && t.processo === "foco.exe" && t.vezes >= 14, t);
  if (nome === "alt-tab") confere("Alt+Tab de 1 s nao conta como tomada", !t?.destacou && t?.processo !== "quadros.exe", t);
  if (nome === "poucas") confere("tres vezes nao bastam para acusar", !t?.destacou, t);
  if (nome === "sem-menu") confere("a mesma pausa sem menu e imagem parada", u.paradas?.some((p) => p[1] >= 25), u.paradas);
  if (nome === "menu-lento") confere("menu lento fica fora do FPS e nao e imagem parada", u.paradas?.length === 0 && u.fps > 320, [u.paradas, u.fps, u.low1]);
  if (nome === "menu") confere("menu longo nao e imagem parada", !(u.paradas?.length), u.paradas);
}
log("FIM", ruim, "ruim"); process.exit(ruim ? 1 : 0);
