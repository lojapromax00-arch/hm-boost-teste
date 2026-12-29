// Roda no Windows: recebe um comando por vez pelo ramo da caixa, usa o app instalado e devolve a foto.
import fs from "node:fs"; import os from "node:os"; import { spawn, execFileSync } from "node:child_process";
const [ramo, minutos = "80"] = process.argv.slice(2), D = "C:/hmteste/caixa", APP = process.env.HMB_APP, JOGO = "C:\\Program Files (x86)\\Steam\\steamapps\\common\\HM Teste\\hmteste.exe";
const SENHA = process.env.SENHA; if (!SENHA) process.exit(1);
import { scryptSync, createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
const chave = scryptSync(SENHA, "hmteste", 32);
const fecha = (b) => { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", chave, iv), x = Buffer.concat([c.update(b), c.final()]); return Buffer.concat([iv, c.getAuthTag(), x]); };
const abre = (b) => { const d = createDecipheriv("aes-256-gcm", chave, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]); };
const T = "C:/hmteste/tela"; fs.mkdirSync(T, { recursive: true });
// Tudo o que vai para o ramo publico vai fechado com senha: o comando, a resposta e a foto.
const guarda = (r) => { fs.writeFileSync(`${D}/resp.bin`, fecha(Buffer.from(JSON.stringify(r)))); if (fs.existsSync(`${T}/tela.jpg`)) fs.writeFileSync(`${D}/tela.bin`, fecha(fs.readFileSync(`${T}/tela.jpg`))); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const git = (...a) => execFileSync("git", ["-C", D, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
let ws, n = 0, erros = []; const fila = new Map();
const cdp = (method, params = {}) => new Promise((r) => { const i = ++n; fila.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (fila.delete(i)) r(null); }, 20000); });
const ligar = async () => {
  if (ws?.readyState === 1) return true;
  for (let i = 0; i < 40; i++) {
    try { const l = await (await fetch("http://127.0.0.1:9222/json")).json(), a = l.find((x) => x.type === "page" && !/overlay/.test(x.url + x.title));
      if (a) { ws = new WebSocket(a.webSocketDebuggerUrl); await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
        ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { fila.get(m.id)?.(m); fila.delete(m.id); } else if (m.method === "Runtime.exceptionThrown") erros.push((m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 400)); };
        await cdp("Runtime.enable"); await cdp("Page.enable"); return true; } } catch {}
    if (i === 8) spawn(APP, [], { detached: true, stdio: "ignore" }).unref();
    await espera(1000);
  } return false; };
const js = async (e) => (await cdp("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }))?.result?.result?.value;
const tela = async () => { fs.rmSync(`${T}/tela.jpg`, { force: true });
  const r = await cdp("Page.captureScreenshot", { format: "jpeg", quality: 70 }); if (r?.result?.data) fs.writeFileSync(`${T}/tela.jpg`, Buffer.from(r.result.data, "base64")); };
const area = () => { fs.rmSync(`${T}/tela.jpg`, { force: true }); execFileSync("powershell", ["-NoProfile", "-Command", `Add-Type -AssemblyName System.Windows.Forms,System.Drawing;$b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds;$i=New-Object System.Drawing.Bitmap $b.Width,$b.Height;[System.Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size);$i.Save('${T}/tela.jpg',[System.Drawing.Imaging.ImageFormat]::Jpeg)`]); };
const tecla = async (k) => { for (const type of ["keyDown", "keyUp"]) await cdp("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: { Enter: 13, Escape: 27, Tab: 9, Backspace: 8 }[k] ?? 0 }); };
const fazer = async ({ acao, args = [] }) => { const [x, y] = [+args[0], +args[1]];
  if (acao === "clicar") for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" ? "none" : "left", clickCount: 1 });
  if (acao === "rolar") await cdp("Input.dispatchMouseEvent", { type: "mouseWheel", x: +(args[1] ?? 600), y: +(args[2] ?? 400), deltaX: 0, deltaY: x });
  if (acao === "digitar") await cdp("Input.insertText", { text: args.join(" ") });
  if (acao === "tecla") await tecla(args[0]);
  if (acao === "jogar") { fs.rmSync("C:/hmteste/jogo-agora.txt", { force: true }); const p = spawn({ cs2: "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Counter-Strike Global Offensive\\game\\bin\\win64\\cs2.exe", lol: "C:\\Riot Games\\League of Legends\\Game\\League of Legends.exe" }[args[1]] ?? JOGO, [String(Math.min(600, x || 165)), args[1] === "exclusiva" ? "1" : "0", "144", "2", "C:\\hmteste\\jogo-agora.txt", "0", args[2] === "congela" ? "70" : "0"], { stdio: "ignore", detached: true }); p.unref(); try { os.setPriority(p.pid, os.constants.priority.PRIORITY_NORMAL); } catch {} await espera(3000);
    // "congela": aos 70 s a imagem para por 12 s, e na mesma hora o navegador do teste comeca a pesar.
    if (args[2] === "congela") { const v = setInterval(() => { try { if (/congelou/.test(fs.readFileSync("C:/hmteste/jogo-agora.txt", "utf8"))) { clearInterval(v); spawn("C:\\hmteste\\fora\\chrome.exe", ["--peso", String(os.cpus().length), "14", "100000"], { stdio: "ignore", detached: true }).unref(); } } catch {} }, 200); setTimeout(() => clearInterval(v), 180000); } }
  if (acao === "abrir") { const p = spawn({ steam: "C:\\Program Files (x86)\\Steam\\steam.exe", lol: "C:\\Riot Games\\League of Legends\\LeagueClient.exe", discord: "C:\\hmteste\\fora\\Discord.exe", navegador: "C:\\hmteste\\fora\\chrome.exe" }[args[0]], args[1] === "pesado" ? ["--peso", "2", "12", "40"] : [], { stdio: "ignore", detached: true }); p.unref(); try { os.setPriority(p.pid, os.constants.priority.PRIORITY_NORMAL); } catch {} await espera(2000); }
  if (acao === "ver") await espera(Math.min(60, x || 0) * 1000);
  await espera(acao === "ver" ? 0 : 1300); if (acao === "area") return area(); await tela(); };
const fim = Date.now() + +minutos * 60000; let feito = 0, parado = Date.now();
await ligar(); await espera(4000); await tela(); guarda({ n: 0, pronto: true }); git("add", "-A"); git("commit", "-qm", "pronto"); git("push", "-q", "origin", `HEAD:${ramo}`); console.log("pronto");
while (Date.now() < fim && Date.now() - parado < 30 * 60000) {
  await espera(1200); let c; try { git("fetch", "-q", "origin", ramo); git("reset", "-q", "--hard", "FETCH_HEAD"); c = JSON.parse(abre(fs.readFileSync(`${D}/cmd.bin`)).toString()); } catch { continue; }
  if (!(c.n > feito)) continue; feito = c.n; parado = Date.now(); erros = []; if (c.acao === "fim") break;
  const ok = await ligar(); let erro = ok ? "" : "o app não respondeu"; try { if (ok) await fazer(c); else area(); } catch (e) { erro = String(e); }
  const onde = await js(`location.hash+" | "+(document.querySelector("#pagina h1")?.innerText??"")`).catch(() => "");
  guarda({ n: c.n, onde, erro, erros }); console.log(c.n, erro ? "erro" : "ok");
  git("add", "-A"); git("commit", "-qm", `r${c.n}`); for (let i = 0; i < 3; i++) { try { git("push", "-q", "origin", `HEAD:${ramo}`); break; } catch { await espera(1500); } }
}
console.log("fim", feito); process.exit(0);
