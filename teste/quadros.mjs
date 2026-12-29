// Quatro partidas: o jogo anota cada quadro, o app conta as travadinhas, e um segundo medidor grava tudo com o aviso de medida perdida.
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
const JOGO = "C:/Program Files (x86)/Steam/steamapps/common/HM Teste/hmteste.exe", Q = "C:/hmteste/quadros.exe", PM = path.join(path.dirname(process.env.HMB_APP), "PresentMon.exe"), cpus = Number(process.env.NUMBER_OF_PROCESSORS);
log("medidor", PM, fs.existsSync(PM), "processadores", cpus);
const vai = (exe, args, saida) => { const p = spawn(exe, args, { stdio: ["ignore", "ignore", saida ? fs.openSync(saida, "w") : "ignore"] }); p.on("error", (e) => log("RUIM", exe, e.message)); return p; };
let antes = (await inv("partidas"))?.partidas?.[0]?.quando;
for (const [cen, nome] of [[0, "normal"], [1, "duas-imagens"], [2, "alt-tab"], [3, "pc-cheio"], [5, "mundo-aberto"], [6, "resolucao"]]) {
  log("PARTIDA", nome, new Date().toISOString());
  const pm = vai(PM, ["--process_name", "hmteste.exe", "--output_file", `C:\\hmteste\\saida\\app\\${nome}-medidor.csv`, "--session_name", "HMProva", "--stop_existing_session", "--no_console_stats", "--track_etw_status", "--qpc_time_ms", "--no_track_display", "--no_track_gpu"], FORA + nome + "-medidor.txt");
  const outra = cen === 2 ? vai(Q, ["janela"]) : null; await espera(2500);
  const jogo = vai(JOGO, ["175", String(cen), `C:\\hmteste\\saida\\app\\${nome}-jogo.csv`]); const acabou = new Promise((r) => jogo.on("exit", r));
  if (cen === 3) { await espera(60000); vai(Q, ["peso", String(cpus), "70"]); }
  // Prioridade alta em quase todos os nucleos: o medidor, que roda em prioridade normal, passa fome.
  if (cen === 4) { await espera(60000); vai(Q, ["peso", String(Math.max(1, cpus - 1)), "70", "alta"]); }
  log("jogo saiu com", await acabou);
  let u; for (let i = 0; i < 16; i++) { await espera(4000); u = (await inv("partidas"))?.partidas?.[0]; if (u && u.quando !== antes) break; u = null; }
  if (u) { antes = u.quando; fs.writeFileSync(FORA + nome + "-app.json", JSON.stringify(u)); log("app", { s: u.duracao_s, frente: u.na_frente_s, fps: u.fps, low1: u.low1, paradas: u.paradas, trav: u.travadinhas }); } else log("RUIM sem relatorio");
  const f = spawn(PM, ["--terminate_existing_session", "--session_name", "HMProva"], { stdio: "ignore" }); await new Promise((r) => f.on("exit", r)); await espera(2000); pm.kill(); outra?.kill();
}
log("FIM"); process.exit(0);
