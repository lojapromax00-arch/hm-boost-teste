// Comanda o HM Boost instalado, pela porta de depuração da janela, e fotografa tudo.
import fs from "node:fs";
import { execSync, spawn } from "node:child_process";
const FORA = "C:/hmteste/saida/app/"; fs.mkdirSync(FORA, { recursive: true });
const log = (...a) => { const t = a.map((x) => typeof x === "string" ? x : JSON.stringify(x)).join(" "); console.log(t); fs.appendFileSync(FORA + "log.txt", t + "\n"); };
// Em que ponto esta: vira um aviso no proprio commit, que da para ler com a rodada andando.
const passo = async (texto) => { log("PASSO", new Date().toISOString().slice(11, 19), texto); if (!process.env.AVISO_TOKEN) return; try { await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/statuses/${process.env.GITHUB_SHA}`, { method: "POST", headers: { authorization: `Bearer ${process.env.AVISO_TOKEN}`, accept: "application/vnd.github+json" }, body: JSON.stringify({ state: "pending", context: `passo ${process.env.AVISO_NOME ?? ""}`, description: texto.slice(0, 130) }) }); } catch {} };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let alvo; for (let i = 0; i < 60 && !alvo; i++) { try { const l = await (await fetch("http://127.0.0.1:9222/json")).json(); if (i === 20) log(l.map((x) => x.url)); alvo = l.find((x) => x.type === "page" && !/overlay/.test(x.url + x.title)); } catch {} if (!alvo) await espera(1000); }
if (!alvo) { log("RUIM a janela do app não respondeu"); process.exit(1); }
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let n = 0; const fila = new Map(), erros = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { fila.get(m.id)?.(m); fila.delete(m.id); } else if (m.method === "Runtime.exceptionThrown") erros.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); };
const cdp = (method, params = {}) => new Promise((r) => { fila.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (expression, limite = 90000) => { const r = await Promise.race([cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }), espera(limite).then(() => null)]); if (!r) return { ERRO: "sem resposta" }; if (r.result?.exceptionDetails) return { ERRO: r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.exception?.value ?? r.result.exceptionDetails.text }; return r.result?.result?.value; };
const inv = (c, a = {}, l) => js(`window.__TAURI_INTERNALS__.invoke(${JSON.stringify(c)}, ${JSON.stringify(a)}).catch((e) => ({ ERRO: String(e?.message ?? e) }))`, l);
const foto = async (nome) => { const r = await Promise.race([cdp("Page.captureScreenshot", { format: "jpeg", quality: 60 }), espera(15000).then(() => null)]); if (r?.result?.data) fs.writeFileSync(FORA + nome + ".jpg", Buffer.from(r.result.data, "base64")); else log("sem foto de", nome); };
const clica = (texto, onde = "document") => js(`(() => { const b = [...${onde}.querySelectorAll("button")].filter((x) => x.offsetParent && !x.disabled).find((x) => x.textContent.trim().startsWith(${JSON.stringify(texto)})); if (!b) return false; b.click(); return true; })()`);
const ir = (id) => js(`location.hash = ${JSON.stringify(id)}; dispatchEvent(new Event("hm-recarregar")); 1`);
const partes = process.argv.slice(2);
// O que o Windows tem de verdade, lido por fora do app: Start de todo servico e estado das tarefas agendadas.
const ps = (c) => { try { return execSync("powershell -NoProfile -Command -", { input: c, encoding: "utf8", timeout: 90000 }); } catch (e) { return "ERRO " + e.message; } };
const doWindows = () => { const m = {}; for (const l of ps(`Get-ChildItem HKLM:\\SYSTEM\\CurrentControlSet\\Services | ForEach-Object { $v = $_.GetValue('Start'); if ($null -ne $v) { "S $($_.PSChildName)=$v" } }; $s = New-Object -ComObject Schedule.Service; $s.Connect(); function L($f) { foreach ($t in $f.GetTasks(1)) { "T $($t.Path)=$($t.Enabled)" }; foreach ($g in $f.GetFolders(0)) { L $g } }; L $s.GetFolder('\\')\n`).split(/\r?\n/)) { const i = l.lastIndexOf("="); if (/^[ST] /.test(l) && i > 0) m[l.slice(0, i)] = l.slice(i + 1); } return m; };
const mudou = (a, b) => Object.keys(a).filter((k) => k in b && a[k] !== b[k]).map((k) => `${k} ${a[k]}->${b[k]}`);
await cdp("Runtime.enable"); await cdp("Page.enable"); await espera(5000);
log("info", await inv("info"));
await foto("00-abriu");
log("texto da abertura", await js("document.body.innerText.slice(0, 900)"));
await clica("Agora não"); await espera(800);

if (partes.includes("telas")) {
  await passo("abrindo todas as telas");
  for (const id of ["inicio", "diagnostico", "problema", "hardware", "desempenho", "defeitos", "controle", "monitor", "ajustes", "servicos", "fabrica", "inicializacao", "abertos", "limpeza", "pastas", "energia", "internet", "caminho", "mudou", "partida", "tempo", "pecas", "modo-jogo", "posso", "guias", "perfis", "fallen", "teste-fps", "aquecimento", "gravar", "overlay", "mouse", "drivers", "correcoes", "programas", "restauracao", "config", "conferir"]) {
    const t0 = Date.now(); await ir(id);
    // Pronta quando não há mais nada girando; no máximo 25 s.
    let girando = true; while (girando && Date.now() - t0 < 25000) { await espera(400); girando = await js(`!!document.querySelector("#pagina .giro, #pagina .carregando, #pagina .esqueleto")`); }
    const s = ((Date.now() - t0) / 1000).toFixed(1), texto = String(await js(`document.getElementById("pagina").innerText`));
    await espera(700); await foto(id); fs.writeFileSync(FORA + id + ".txt", texto);
    const lixo = texto.match(/.{0,40}(undefined|NaN|\[object).{0,40}/)?.[0], falhou = texto.match(/.{0,60}(Não deu para|não respondeu|Tentar de novo).{0,80}/)?.[0];
    log(`TELA ${id} ${s}s ${girando ? "AINDA CARREGANDO" : ""} ${texto.length < 80 ? "QUASE VAZIA" : ""} ${lixo ? "LIXO: " + lixo : ""} ${falhou ? "| " + falhou.replace(/\s+/g, " ") : ""}`);
  }
}
log("janela", await js("[innerWidth, innerHeight, screen.availWidth, screen.availHeight, devicePixelRatio, screenX, screenY]"));
if (partes.includes("pastas")) {
  const ini = await inv("pastas_inicio"), u = ini?.unidades?.[0] ?? ini?.[0]; log("pastas_inicio", JSON.stringify(ini).slice(0, 300));
  const t0 = Date.now(), r = await inv("pastas_medir", { letra: "C:" }, 600000), GB = 2 ** 30;
  log(`PASTAS ${((Date.now() - t0) / 1000).toFixed(0)} s: somou ${(r?.medido / GB).toFixed(1)} GB de ${((r?.total - r?.livre) / GB).toFixed(1)} usados, ${r?.arquivos} arquivos, ${r?.sem_acesso} sem acesso, nuvem ${r?.nuvem}`, r?.ERRO ?? "");
  const v = await inv("pastas_ver", { letra: "C:", id: 0 }); log("maiores:", (v?.itens ?? []).slice(0, 12).map((x) => `${x.nome} ${(x.bytes / GB).toFixed(1)}`).join(", "));
  await ir("pastas"); await espera(3000); await foto("pastas-medido");
}
if (partes.includes("conferir")) {
  await ir("conferir"); await espera(2500); log("clicou Conferir:", await clica("Conferir agora") || await clica("Conferir de novo"));
  const t0 = Date.now(); await espera(3000); for (let i = 0; i < 180 && !(await js(`[...document.querySelectorAll("button")].some((b) => b.offsetParent && b.textContent.trim() === "Conferir de novo")`)); i++) await espera(2000);
  const r = (await inv("provas_agora"))?.ultimo; fs.writeFileSync(FORA + "provas.json", JSON.stringify(r, null, 1));
  const l = Array.isArray(r) ? r : r?.itens ?? r?.provas ?? []; log(`CONFERIR ${Math.round((Date.now() - t0) / 1000)} s, ${l.length} leituras`, r?.ERRO ?? "");
  for (const x of l) if (JSON.stringify(x).match(/"(erro|falhou|ruim|lento|aviso)"/)) log("  ", JSON.stringify(x).slice(0, 400));
  await ir("conferir"); await espera(2500); await foto("conferido"); fs.writeFileSync(FORA + "conferido.txt", String(await js(`document.getElementById("pagina").innerText`)));
}
if (partes.includes("jogo")) {
  const p = (await inv("prefs_ler")); log("prefs", p);
  const j0 = await inv("jogo_status"); log("modo jogo antes", JSON.stringify(j0).slice(0, 700));
  // Como a pessoa faria: liga o Modo Jogo e o contador, nas próprias chaves do app.
  log("liga o Modo Jogo:", await inv("jogo_salvar", { config: { ...j0.config, ligado: true } }), "contador:", await inv("prefs_salvar", { prefs: { ...p.prefs, overlay: true } }));
  const jogo = spawn("C:\\Program Files (x86)\\Steam\\steamapps\\common\\HM Teste\\hmteste.exe", ["165"], { stdio: "ignore" });
  const acabou = new Promise((r) => jogo.on("exit", r));
  for (const s of [20, 45, 80, 130]) {
    await espera((s - (globalThis.ja ?? 0)) * 1000); globalThis.ja = s;
    const o = await inv("overlay_dados"), g = await inv("jogo_status");
    log(`aos ${s} s`, { fps: o?.fps, erro: o?.erro, em_jogo: o?.em_jogo }, { ativo: g?.ativo, jogo: g?.jogo, simulado: g?.simulado });
  }
  await acabou; log("o jogo fechou");
  let p1; for (let i = 0; i < 12; i++) { await espera(5000); p1 = await inv("partidas"); if (p1?.partidas?.length) break; }
  fs.writeFileSync(FORA + "partidas.json", JSON.stringify(p1, null, 1)); const u = p1?.partidas?.[0];
  log(u ? { jogo: u.jogo, duracao: u.duracao_s, fps: u.fps, low1: u.low1, quadros: u.quadros, travas: u.travadas ?? u.travadinhas ?? u.quedas?.length } : "RUIM nenhuma partida gravada");
  log("modo jogo depois", JSON.stringify(await inv("jogo_status")).slice(0, 400));
  await ir("partida"); await espera(4000); await foto("partida-depois"); fs.writeFileSync(FORA + "partida-depois.txt", String(await js(`document.getElementById("pagina").innerText`)));
}
if (partes.includes("soltos")) {
  // Partida curta: o app tem de dizer por que nao virou relatorio.
  const c = spawn("C:\\Program Files (x86)\\Steam\\steamapps\\common\\HM Teste\\hmteste.exe", ["50"], { stdio: "ignore" }); await new Promise((r) => c.on("exit", r)); await espera(15000);
  await ir("inicio"); await espera(5000); await foto("curta"); log("partida curta:", (String(await js(`document.getElementById("pagina").innerText`)).match(/.{0,20}sem relatório[\s\S]{0,200}/)?.[0] ?? "RUIM nada na tela").replace(/\s+/g, " "));
  // Fecha pelo app so o programa escolhido; o vizinho tem de ficar.
  spawn("notepad.exe", [], { detached: true, stdio: "ignore" }); spawn("mspaint.exe", [], { detached: true, stdio: "ignore" }).on("error", () => {}); await espera(6000);
  await ir("abertos"); await espera(8000); await clica("Mostrar todos"); await espera(800); await foto("abertos-antes"); const lista = () => ps("Get-Process | Where-Object MainWindowHandle -ne 0 | ForEach-Object { $_.ProcessName }\n").split(/\r?\n/).filter(Boolean).sort(); const p0 = lista();
  log("clicou Fechar no Bloco de Notas:", await js(`(() => { const l = [...document.querySelectorAll("#pagina [data-exe]")].find((x) => /notepad/i.test(x.dataset.exe)); const b = l && [...l.querySelectorAll("button")].find((x) => /^Fechar/.test(x.textContent.trim())); b?.click(); return l ? !!b : "sem linha: " + [...document.querySelectorAll("#pagina [data-exe]")].map((x) => x.dataset.exe).join(","); })()`)); await espera(1500);
  await js(`(() => { const b = [...document.querySelectorAll("[role=dialog] button")].find((x) => /^Fechar/.test(x.textContent.trim())); b?.click(); return !!b; })()`); await espera(6000); await foto("abertos-depois");
  const p1 = lista(), sairam = p0.filter((x) => !p1.includes(x)); log(sairam.length === 1 && /notepad/i.test(sairam[0]) ? "FECHAR ok: so o Bloco de Notas saiu" : `RUIM sairam: ${sairam.join(", ") || "nenhum"}; antes: ${p0.join(", ")}`);
  for (const [nome, args] of [["dns_estado", {}], ["pontos", {}], ["hardware", {}], ["drivers_rede_audio", {}]]) log("LEITURA", nome, JSON.stringify(await inv(nome, args, 60000)).slice(0, 900));
}
if (partes.includes("detalhes")) {
  // Três programas diferentes com o mesmo nome de arquivo: dois dizem de quem são, o terceiro não diz nada.
  const cria = (pasta, titulo, empresa) => ps(`New-Item -ItemType Directory -Force C:\\hmteste\\${pasta} | Out-Null; Add-Type -ReferencedAssemblies System.Windows.Forms, System.Drawing -OutputType WindowsApplication -OutputAssembly C:\\hmteste\\${pasta}\\launcher.exe -TypeDefinition '${titulo ? `[assembly: System.Reflection.AssemblyTitle("${titulo}")] [assembly: System.Reflection.AssemblyCompany("${empresa}")] ` : ""}public class P { [System.STAThread] public static void Main() { var f = new System.Windows.Forms.Form(); f.Text = "Janela ${pasta}"; System.Windows.Forms.Application.Run(f); } }'\n`);
  log("criou", cria("alfa", "Programa Alfa", "Empresa Alfa"), cria("beta", "Programa Beta", "Empresa Beta"), cria("gama", "", ""));
  ps(`Set-ItemProperty HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run Alfa '"C:\\hmteste\\alfa\\launcher.exe" -min'\n`);
  for (const p of ["alfa", "beta", "gama"]) spawn(`C:\\hmteste\\${p}\\launcher.exe`, [], { detached: true, stdio: "ignore" }).on("error", (e) => log("RUIM não abriu", p, e.message));
  const vivos = () => ps("Get-Process launcher -ErrorAction SilentlyContinue | ForEach-Object { $_.Path }\n").split(/\r?\n/).filter(Boolean).map((x) => x.split("\\")[2]).sort().join(",");
  const linhas = () => js(`[...document.querySelectorAll('#pagina [data-exe="launcher.exe"]')].map((l) => l.dataset.prog + " => " + l.innerText.replace(/\\s+/g, " "))`);
  await espera(4000); log("abertos por fora:", vivos()); await ir("abertos"); await espera(9000); await clica("Mostrar todos"); await espera(1000);
  const l0 = await linhas(); log(l0.length === 3 ? "TRES ok:" : "RUIM esperava 3 linhas:", l0); const sozinho = l0.filter((x) => /Não abrir com o Windows/.test(x)); log(sozinho.length === 1 && /alfa/.test(sozinho[0]) ? "INICIO ok: só o Alfa abre com o Windows" : `RUIM início: ${JSON.stringify(sozinho)}`);
  await js(`document.querySelector('#pagina [data-exe="launcher.exe"]')?.scrollIntoView({ block: "center" }); 1`); await foto("tres-launchers");
  const fecha = (que) => js(`(() => { const l = [...document.querySelectorAll('#pagina [data-exe="launcher.exe"]')].find((x) => x.dataset.prog.includes(${JSON.stringify(que)})); const b = l && [...l.querySelectorAll("button")].find((x) => x.textContent.trim() === "Fechar"); b?.click(); return !!b; })()`);
  log("fechou Beta:", await fecha("beta")); await espera(8000); { const v = vivos(); log(v === "alfa,gama" ? "FECHAR ok: só o Beta saiu" : `RUIM ficaram: ${v}`); }
  log("fechou o sem nome:", await fecha("gama")); await espera(8000); { const v = vivos(); log(v === "alfa" ? "FECHAR ok: só o sem nome saiu" : `RUIM ficaram: ${v}`); } await foto("tres-launchers-depois"); log(await linhas());
  log("id que não existe:", await inv("abertos_fechar", { id: "launcher.exe|nada|", forca: false }));
  // Plano de energia de antes apagado por fora.
  const G = "11111111-2222-3333-4444-555555555555"; log(ps(`powercfg /duplicatescheme 381b4222-f694-41f0-9685-ff5bb260df2e ${G}; powercfg /setactive ${G}; powercfg /getactivescheme\n`).trim());
  log("plano ligado:", await inv("ajuste_aplicar", { id: "plano_energia" })); log("apagado:", ps(`powercfg /delete ${G}; powercfg /getactivescheme\n`).trim()); log("plano desfeito:", await inv("ajuste_desfazer", { id: "plano_energia" }));
  { const ativo = ps("powercfg /getactivescheme\n").trim(), h = JSON.stringify((await inv("historico_listar")).slice(0, 4)) + JSON.stringify((await inv("historico_listar")).slice(-4)); log(/381b4222/i.test(ativo) && /não existe mais/.test(h) ? "PLANO ok:" : "RUIM plano:", ativo, (h.match(/O plano de energia de antes[^"]*/) ?? ["sem nota"])[0]); }
  // Destravar o Windows Update: vale, com arquivo preso, e com o serviço desligado. No meio, medir tem de dizer o que está rodando.
  const D = "C:\\Windows\\SoftwareDistribution\\Download"; ps(`New-Item -ItemType Directory -Force ${D}\\hmteste | Out-Null; Set-Content ${D}\\hmteste\\a.txt x\n`);
  const indo = inv("corrigir", { id: "update" }, 120000); await espera(700); { const r = JSON.stringify(await inv("disco_medir", { letra: "C:" }, 60000)); log(/fazendo um conserto rápido/.test(r) ? "TAREFA ok:" : "RUIM tarefa:", r.slice(0, 200)); }
  { const r = await indo, ficou = ps(`Test-Path ${D}\\hmteste\\a.txt\n`).trim(); log(ficou === "False" && !r?.ERRO ? "UPDATE ok:" : "RUIM update:", r, "arquivo ficou:", ficou, ps("(Get-Service wuauserv).Status\n").trim()); }
  ps(`New-Item -ItemType Directory -Force ${D}\\hmteste | Out-Null; Set-Content ${D}\\hmteste\\preso.txt x\n`); const preso = spawn("powershell", ["-NoProfile", "-Command", `$f = [IO.File]::Open('${D}\\hmteste\\preso.txt','Open','Read','None'); Start-Sleep 60`], { stdio: "ignore" }); await espera(4000);
  { const r = JSON.stringify(await inv("corrigir", { id: "update" }, 120000)); log(/não saiu/.test(r) ? "PRESO ok:" : "RUIM preso:", r); } preso.kill(); await espera(1500);
  ps("Stop-Service bits -Force; Set-Service bits -StartupType Disabled\n"); { const r = JSON.stringify(await inv("corrigir", { id: "update" }, 120000)); log(/desligado neste PC/.test(r) ? "DESLIGADO ok:" : "RUIM desligado:", r); } ps("Set-Service bits -StartupType Manual\n");
  { const r = JSON.stringify(await inv("corrigir", { id: "update" }, 120000)); log(!/ERRO/.test(r) ? "UPDATE de novo ok:" : "RUIM update de novo:", r); }
  await ir("correcoes"); await espera(3000); await foto("correcoes-depois");
}
if (partes.includes("otimizar")) {
  const resumo = (l) => Object.fromEntries((l ?? []).map((a) => [a.id, a.ativo]));
  const antes = resumo(await inv("ajustes_listar"));
  // Ligado antes, à mão: "só a última otimização" não pode mexer nele.
  log("menus à mão", await inv("ajuste_aplicar", { id: "menus" })); antes.menus = true;
  const win0 = doWindows(); log("lidos por fora:", Object.keys(win0).length, "servicos e tarefas");
  await ir("inicio"); await espera(6000); await foto("ot-0-painel");
  log("clicou Otimizar:", await clica("Otimizar agora") || await clica("Analisar o PC"));
  for (let i = 0; i < 40; i++) { await espera(1500); if (await js(`[...document.querySelectorAll("button")].some((b) => b.offsetParent && !b.closest("#menu") && b.textContent.trim() === "Otimizar")`)) break; }
  await foto("ot-1-achou"); log("achou", String(await js(`document.querySelector("[role=dialog]")?.innerText ?? document.body.innerText`)).replace(/\s+/g, " ").slice(0, 900));
  await js(`(() => { const b = [...document.querySelectorAll("button")].find((x) => x.offsetParent && !x.closest("#menu") && x.textContent.trim() === "Otimizar"); b?.click(); return !!b; })()`);
  const t0 = Date.now(); let fim = false;
  while (!fim && Date.now() - t0 < 300000) {
    await espera(1500);
    if (await clica("Continuar sem o ponto")) { await foto("ot-2-sem-ponto"); log("o ponto não saiu, seguiu sem"); }
    fim = await js(`[...document.querySelectorAll("button")].some((b) => b.offsetParent && ["Pronto", "Reiniciar agora"].includes(b.textContent.trim()))`);
  }
  await espera(1500); await foto("ot-3-pronto"); log(`otimizou em ${Math.round((Date.now() - t0) / 1000)} s`, String(await js(`document.querySelector("[role=dialog]")?.innerText ?? ""`)).replace(/\s+/g, " ").slice(0, 1200));
  await js(`document.querySelectorAll("details").forEach((d) => { d.open = true; }); 1`); fs.writeFileSync(FORA + "ot-3-pronto.txt", String(await js(`document.querySelector("[role=dialog]")?.innerText ?? ""`)));
  const meio = resumo(await inv("ajustes_listar")); log("ligados agora:", Object.keys(meio).filter((k) => meio[k] && !antes[k]).join(" "));
  const win1 = doWindows(); log("o Windows mudou em", mudou(win0, win1).length, mudou(win0, win1).slice(0, 60).join(" | "));
  log("última:", await inv("ultima_ler")); await clica("Depois") || await clica("Pronto"); await espera(4000);
  await clica("Opções"); await espera(600); log("clicou Desfazer:", await clica("Desfazer")); await espera(1500); await foto("ot-4-desfazer");
  log("escolheu a última:", await js(`(() => { const b = document.querySelector('.es-opcao[data-id="ultima"]'); b?.click(); return !!b; })()`)); await espera(12000); await foto("ot-5-desfeito");
  { const so = resumo(await inv("ajustes_listar")), dif = Object.keys(so).filter((k) => so[k] !== antes[k]); log(!Object.keys(meio).some((k) => meio[k] && !antes[k]) ? "RUIM o Otimizar não ligou nada: nada provado" : dif.length ? `RUIM a última não voltou igual: ${dif.join(" ")}` : "ULTIMA ok: voltou só o que o Otimizar ligou; o ligado à mão ficou"); }
  antes.menus = false;
  log("desfazer", await inv("voltar_partes"), await inv("voltar_tudo", {}, 180000));
  const depois = resumo(await inv("ajustes_listar")); const dif = Object.keys(depois).filter((k) => depois[k] !== antes[k]);
  const win2 = doWindows(), falta = mudou(win0, win2); log(!mudou(win0, win1).length ? "RUIM nenhum servico nem tarefa mudou: nada provado" : falta.length ? `RUIM no Windows nao voltou: ${falta.join(" | ")}` : "WINDOWS ok: servicos e tarefas iguais ao comeco");
  await ir("servicos"); await espera(5000); await foto("servicos-depois"); fs.writeFileSync(FORA + "servicos-depois.txt", String(await js(`document.getElementById("pagina").innerText`)));
  log(dif.length ? `RUIM não voltou igual: ${dif.join(" ")}` : "DESFAZER ok: os ajustes ficaram iguais ao começo");
}
log("erros de JavaScript:", erros.length ? erros : "nenhum");
if (partes.includes("cliente")) {
  await passo("ponto de restauracao e apps de fabrica");
  // So existe no Windows de casa: ponto de restauracao e apps de fabrica.
  log("windows:", ps("(Get-CimInstance Win32_OperatingSystem | ForEach-Object { $_.Caption + ' ' + $_.Version + ' ' + $_.OSArchitecture })").trim());
  const freq = () => ps("$v = (Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\SystemRestore' -Name SystemRestorePointCreationFrequency -ErrorAction SilentlyContinue).SystemRestorePointCreationFrequency; if ($null -eq $v) { 'nada' } else { $v }").trim();
  const f0 = freq(), r = await inv("ponto_restauracao", {}, 240000), f1 = freq();
  const fora = ps("Get-ComputerRestorePoint | ForEach-Object { \"$($_.SequenceNumber) $($_.Description)\" }").trim(), lista = await inv("pontos");
  log(fora.includes("HM Boost") ? "PONTO ok" : "RUIM PONTO", { devolveu: r, fora, lista: JSON.stringify(lista).slice(0, 300), intervalo: `${f0} -> ${f1}` });
  if (f0 !== f1) log("RUIM o intervalo dos pontos mudou");
  await ir("restauracao"); await espera(6000); await foto("ponto-criado");
  const fab = await inv("fabrica_listar", {}, 120000); fs.writeFileSync(FORA + "fabrica.json", JSON.stringify(fab, null, 1));
  const apps = (Array.isArray(fab) ? fab : fab?.apps ?? fab?.itens ?? []); log("apps de fabrica:", apps.length, apps.filter((a) => a.instalado).map((a) => a.nome).slice(0, 40).join(", "));
  const alvo = ["Microsoft.BingWeather", "Microsoft.BingNews", "Microsoft.MicrosoftSolitaireCollection", "Microsoft.WindowsFeedbackHub", "Microsoft.GetHelp", "Clipchamp.Clipchamp"].find((id) => apps.some((a) => a.id === id && a.instalado));
  const conta = () => ps("(Get-AppxPackage | Measure-Object).Count").trim(), tem = (id) => ps(`if (Get-AppxPackage -Name '${id}') { 'sim' } else { 'nao' }`).trim();
  if (alvo) { const a0 = [conta(), tem(alvo)], n = await inv("fabrica_remover", { ids: [alvo] }, 180000), a1 = [conta(), tem(alvo)]; log(a0[1] === "sim" && a1[1] === "nao" ? "FABRICA ok" : "RUIM FABRICA", { alvo, removeu: n, antes: a0, depois: a1 }); } else log("nenhum app de fabrica para remover nesta maquina");
}
if (partes.includes("partidas")) {
  const ST = "C:/Program Files (x86)/Steam/", GA = ST + "steamapps/common/Counter-Strike Global Offensive/game/", US = ST + "userdata/11111111/", RI = "C:/Riot Games/";
  const ARQ = { local: US + "config/localconfig.vdf", auto: GA + "csgo/cfg/autoexec.cfg", conv: US + "730/local/cfg/cs2_user_convars_0_slot0.vcfg", tec: US + "730/local/cfg/cs2_user_keys_0_slot0.vcfg", video: US + "730/local/cfg/cs2_video.txt" };
  const leTudo = () => Object.fromEntries(Object.entries(ARQ).map(([k, p]) => [k, fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null]));
  const abre = (exe, args = []) => { const p = spawn(exe, args, { stdio: "ignore", detached: true }); p.on("error", (e) => log("RUIM nao abriu", exe, e.message)); return p; };
  const vivos = (nome) => Number(ps(`@(Get-Process '${nome}' -ErrorAction SilentlyContinue).Count`).trim());
  const prio = (nome) => ps(`(Get-Process '${nome}' -ErrorAction SilentlyContinue | ForEach-Object { $_.PriorityClass }) -join ','`).trim();
  const naFrente = () => ps(`Add-Type -Name F -Namespace W -MemberDefinition '[DllImport("user32.dll")] public static extern System.IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(System.IntPtr h, out uint p);'; $p = 0; [void][W.F]::GetWindowThreadProcessId([W.F]::GetForegroundWindow(), [ref]$p); (Get-Process -Id $p).ProcessName`).trim();
  const rodando = () => ps("(Get-Service | Where-Object Status -eq Running | ForEach-Object Name) -join ','").trim().split(",");
  const mesa = (nome) => ps(`Add-Type -AssemblyName System.Windows.Forms, System.Drawing; $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object System.Drawing.Bitmap $b.Width, $b.Height; [System.Drawing.Graphics]::FromImage($i).CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save('${(FORA + nome).replace(/\//g, "\\")}.png')\n`);
  const cfg = async (muda) => { const j = await inv("jogo_status"); const r = await inv("jogo_salvar", { config: { ...j.config, ...muda } }); if (r?.ERRO) log("RUIM jogo_salvar", r.ERRO); };
  // O app nao conta no FPS os segundos com a imagem parada (mostra a parte). A conta do jogo faz igual: segundo sem linha, ou com menos de 1/4 do normal, e parada.
  const comImagem = (t) => { const l = [...t.matchAll(/^(\d+) (\d+) /gm)].map((m) => [+m[1], +m[2]]).slice(0, -1), o = l.map((x) => x[1]).sort((a, b) => a - b), meio = o[o.length >> 1] ?? 0, bons = l.filter((x) => x[1] >= meio / 4); return { fps: +(bons.reduce((s, x) => s + x[1], 0) / Math.max(1, bons.length)).toFixed(1), parado: (l.at(-1)?.[0] ?? 0) + 1 - bons.length }; };
  const doJogo = (nome) => { const t = fs.existsSync(FORA + nome + ".txt") ? fs.readFileSync(FORA + nome + ".txt", "utf8") : ""; return { total: t.match(/TOTAL.*/)?.[0] ?? t.slice(-200), pior: Math.min(...[...t.matchAll(/^(\d+) (\d+) na frente/gm)].map((m) => +m[2]).slice(5, -2)), ...comImagem(t) }; };
  const nova = async (antes) => { for (let i = 0; i < 16; i++) { await espera(5000); const p = await inv("partidas"); const u = p?.partidas?.[0]; if (u && u.quando !== antes) return u; } return null; };
  const ultimaQuando = async () => (await inv("partidas"))?.partidas?.[0]?.quando;
  const resumo = (u) => u && ({ jogo: u.jogo, s: u.duracao_s, fps: u.fps, low1: u.low1, quedas: u.quedas?.length, causas: JSON.stringify(u.quedas ?? []).slice(0, 700), pesados: JSON.stringify(u.pesados ?? []).slice(0, 300), trav: u.travadinhas && { total: u.travadinhas.total }, modo: u.modo, paradas: u.paradas, na_parada: u.na_parada, gargalo: u.gargalo && { cpu: u.gargalo.cpu, gpu: u.gargalo.gpu }, fechou: u.fechou });
  // --- Config de pro, com a Steam aberta
  await passo("Config de pro: aplicando"); const orig = leTudo(); abre(ST + "steam.exe"); await espera(3000);
  const e0 = await inv("fallen_estado"); log("config de pro antes", JSON.stringify(e0).slice(0, 500));
  const PARTES = ["sens", "teclas", "granadas", "teclas_mira", "rodinha", "ping", "mira", "arma", "mao", "sniper", "radar", "hud", "som", "visual", "fps", "resolucao", "graficos"];
  const av = await inv("fallen_aplicar", { dpi: 800, partes: PARTES }, 120000); await espera(4000);
  const dep = leTudo(), e1 = await inv("fallen_estado"); fs.writeFileSync(FORA + "autoexec-aplicado.cfg", dep.auto ?? ""); fs.writeFileSync(FORA + "video-aplicado.txt", dep.video ?? "");
  const opc = dep.local?.match(/"730"[\s\S]*?"LaunchOptions"\s+"([^"]*)"/)?.[1];
  const bom = !av?.ERRO && opc === "-novid +exec autoexec" && dep.local.includes('"-dota"') && dep.auto.includes('say oi') && /fullscreen"\s+"1"/.test(dep.video) && vivos("steam") === 1 && e1?.aplicado;
  log(bom ? "CONFIG ok aplicou, com a Steam fechando e voltando" : "RUIM CONFIG", { avisos: av, opc, steam: vivos("steam"), aplicado: e1?.aplicado, partes: e1?.partes?.length, erro: e1?.erro });
  await ir("fallen"); await espera(4000); await foto("config-aplicada");
  // O jogo abre, roda o autoexec e guarda os valores ao sair; a pessoa mudou so a sensibilidade.
  const guarda = () => { const vs = {}; for (const m of dep.auto.matchAll(/^\s*([a-z_][\w]*)\s+"([^"]*)"\s*$/gim)) if (!/^(bind|unbind|echo|exec|toggle|host_writeconfig)$/i.test(m[1])) vs[m[1]] = m[2]; vs.sensitivity = "1.250000"; let t = orig.conv; for (const [k, v] of Object.entries(vs)) { const re = new RegExp(`("${k}"\\s+")[^"]*"`, "i"); t = re.test(t) ? t.replace(re, `$1${v}"`) : t.replace(/\n\t}\n}\n$/, `\n\t\t"${k}"\t\t"${v}"\n\t}\n}\n`); } fs.writeFileSync(ARQ.conv, t); return Object.keys(vs).length; };
  // --- 4 partidas de CS2 com um navegador pesando no fundo: sem, com, com, sem o Modo Jogo
  await inv("prefs_salvar", { prefs: { ...(await inv("prefs_ler")), overlay: true } });
  const CS = GA + "bin/win64/cs2.exe", cpus = Number(process.env.NUMBER_OF_PROCESSORS); log("processadores:", cpus);
  const chrome = abre("C:/hmteste/fora/chrome.exe", ["--peso", String(cpus), "12", "40"]); await espera(1500);
  log("navegador nasceu com prioridade", prio("chrome")); ps("(Get-Process chrome).PriorityClass = 'Normal'"); log("navegador comeca em", prio("chrome"));
  const antesServ = rodando(), placar = { sem: [], com: [] };
  for (const [i, com] of [false, true, true, false].entries()) {
    const nome = `cs2-${i + 1}-${com ? "com" : "sem"}`; await cfg({ ligado: com, rebaixar: true, servicos: true });
    await passo(`CS2: partida ${i + 1} de 4, ${com ? "com" : "sem"} o Modo Jogo`); const q0 = await ultimaQuando(), j = abre(CS, ["150", "0", "200", "3", FORA + nome + ".txt"]), fim = new Promise((r) => j.on("exit", r));
    await espera(50000); if (i === 1) { mesa("jogo-com-contador"); await foto("app-durante"); }
    if (i === 0) log("na frente durante o jogo:", naFrente());
    const no = await inv("jogo_status"), ov = await inv("overlay_dados"), p = prio("chrome"), agoraServ = rodando(), parou = antesServ.filter((s) => !agoraServ.includes(s));
    log(nome, "aos 50 s", { em_jogo: ov?.em_jogo, fps: ov?.fps, erro: ov?.erro, ativo: no?.ativo, jogo: no?.jogo, priorizados: no?.priorizados, chrome: p, servicos_parados: no?.servicos_parados, parou });
    if (com !== (p === "BelowNormal")) log("RUIM prioridade do navegador", p, "com Modo Jogo:", com);
    if (i === 0) log("jogo guardou", guarda(), "opcoes");
    await fim; const u = await nova(q0), t = doJogo(nome); placar[com ? "com" : "sem"].push(Number(t.total.match(/= ([\d.]+) FPS/)?.[1]));
    log(nome, t, resumo(u) ?? "RUIM sem relatorio"); const pa = (u?.paradas ?? []).reduce((s, x) => s + x[1], 0); if (u) log(Math.abs(u.fps - t.fps) <= 0.05 * u.fps && Math.abs(pa - t.parado) <= 4 + t.parado * 0.25 ? "FPS ok" : "RUIM FPS", { app: +u.fps.toFixed(1), jogo: t.fps, parado_app: pa, parado_jogo: t.parado, na_parada: u.na_parada ?? null });
    if (u) { fs.writeFileSync(FORA + nome + ".json", JSON.stringify(u, null, 1)); await ir("partida"); await espera(3500); await foto(nome); fs.writeFileSync(FORA + nome + "-tela.txt", String(await js(`document.getElementById("pagina").innerText`))); }
    const volta = prio("chrome"), depoisServ = rodando(), serv = antesServ.filter((s) => !depoisServ.includes(s)); log(volta === "Normal" ? "VOLTA ok" : "RUIM nao voltou", { chrome: volta, o_app_parou: no?.servicos_parados, pararam_sozinhos: serv });
    if (i === 0) { log("na frente quando o jogo fechou:", naFrente()); const e2 = await inv("fallen_estado"); const d = e2?.no_jogo?.diferentes ?? []; log(d.length === 1 && d[0][0] === "sensitivity" ? "CONFERIU ok" : "RUIM conferencia", e2?.no_jogo); await ir("fallen"); await espera(3000); await foto("config-conferida"); }
  }
  log("PLACAR FPS contado pelo jogo", placar);
  const lista = (await inv("partidas"))?.partidas ?? []; log("comparacao", JSON.stringify((await inv("partidas"))?.comparacao ?? null).slice(0, 500), "partidas", lista.length);
  // --- volta da Config de pro
  await passo("Config de pro: desfazendo"); const dz = await inv("fallen_desfazer", {}, 120000); await espera(4000); const fim = leTudo(); let ruim = [];
  if (fim.auto !== orig.auto) ruim.push("autoexec"); if (fim.video !== orig.video) ruim.push("video"); const deFab = fs.readFileSync(GA + "csgo/cfg/user_keys_default.vcfg", "utf8"), teclas = (x) => { const m = new Map(); for (const f of [deFab, x]) for (const q of f.matchAll(/^\s*"([^"]+)"\s+"([^"]*)"/gm)) m.set(q[1].toLowerCase(), q[2]); return [...m].filter((q) => q[1] !== "<unbound>").map((q) => q.join("=")).sort().join("|"); }; if (teclas(fim.tec) !== teclas(orig.tec)) ruim.push("teclas: " + teclas(fim.tec)); if (fim.local !== orig.local) ruim.push("opcoes da Steam");
  const vals = (t) => [...t.matchAll(/^\s*"([^"]+)"\s+"([^"]*)"/gm)].map((m) => `${m[1]}=${m[2]}`).sort().join("|"); if (vals(fim.conv) !== vals(orig.conv)) ruim.push("opcoes do jogo: " + vals(fim.conv).slice(0, 400));
  log(dz?.ERRO || ruim.length ? "RUIM DESFAZER config" : "DESFAZER CONFIG ok: os 5 arquivos ficaram como eram", { dz, ruim }); for (const k of Object.keys(ARQ)) if (fim[k] !== orig[k]) fs.writeFileSync(FORA + `nao-voltou-${k}.txt`, `${orig[k]}\n=======\n${fim[k]}`);
  // --- LoL: o cliente nunca pode ser fechado pelo app; o Discord da lista sim. O cliente tambem fecha e volta sozinho.
  await cfg({ ligado: true, fechar: ["discord.exe", "leagueclient.exe", "leagueclientux.exe", "riotclientservices.exe"] }); log("lista de fechar ficou", (await inv("jogo_status"))?.config?.fechar);
  abre(RI + "Riot Client/RiotClientServices.exe"); abre(RI + "League of Legends/LeagueClient.exe"); abre(RI + "League of Legends/LeagueClientUx.exe"); abre("C:/hmteste/fora/Discord.exe"); await espera(8000);
  const parado = await inv("jogo_status"); log(parado?.ativo ? "RUIM ligou so com o cliente aberto" : "LOL ok: so o cliente nao liga o Modo Jogo");
  // O navegador do teste sai e so volta, pesando 14 s, quando o jogo congela: o relatorio tem de dar o nome dele.
  ps("Stop-Process -Name chrome -Force"); let pesou = 0; const vigia = setInterval(() => { try { if (!pesou && /congelou/.test(fs.readFileSync(FORA + "lol.txt", "utf8"))) { pesou = Date.now(); clearInterval(vigia); abre("C:/hmteste/fora/chrome.exe", ["--peso", String(cpus), "14", "100000"]); } } catch {} }, 200);
  await passo("LoL: partida"); const q1 = await ultimaQuando(), lol = abre(RI + "League of Legends/Game/League of Legends.exe", ["150", "0", "144", "2", FORA + "lol.txt", "0", "85"]), fimLol = new Promise((r) => lol.on("exit", r));
  await espera(40000); const v = { cliente: vivos("LeagueClient"), ux: vivos("LeagueClientUx"), riot: vivos("RiotClientServices"), discord: vivos("Discord") };
  log(v.cliente && v.ux && v.riot && !v.discord ? "LOL ok: fechou o Discord e deixou o cliente" : "RUIM LOL", v, { jogo: (await inv("jogo_status"))?.jogo });
  ps("Stop-Process -Name LeagueClientUx -Force"); await espera(20000); abre(RI + "League of Legends/LeagueClientUx.exe"); await fimLol;
  const ul = await nova(q1); await espera(5000); log(vivos("LeagueClient") && vivos("LeagueClientUx") ? "LOL ok: o cliente continua depois da partida" : "RUIM o cliente sumiu", resumo(ul) ?? "RUIM sem relatorio do LoL");
  // O jogo congelou 12 s aos 85 s: o relatorio tem de contar a parada, e nao tratar como Alt+Tab.
  const par = ul?.paradas ?? [], soma = par.reduce((s, x) => s + x[1], 0); log(par.length === 1 && soma >= 9 && soma <= 14 ? "PARADA ok" : "RUIM imagem parada", par);
  if (ul) { await ir("partida"); await espera(3500); await foto("lol-relatorio"); const tx = String(await js(`document.getElementById("pagina").innerText`)); log(/imagem parou/i.test(tx) ? "PARADA NA TELA ok" : "RUIM a tela nao fala da parada", tx.slice(0, 500));
    const np = ul.na_parada; log(np?.processo === "chrome.exe" && np.vezes === 1 && np.fechavel ? "QUEM PESAVA ok" : "RUIM quem pesava", np ?? "ninguem", { navegador_abriu: !!pesou });
    log(/Google Chrome usou em média \d+% do processador durante a parada/.test(tx.replace(/\s+/g, " ")) ? "QUEM PESAVA NA TELA ok" : "RUIM a tela nao diz quem pesava", tx.match(/.{0,60}usou em média.{0,160}/)?.[0] ?? "sem frase");
    fs.writeFileSync(FORA + "lol.json", JSON.stringify(ul, null, 1)); fs.writeFileSync(FORA + "lol-tela.txt", tx); }
  clearInterval(vigia); ps("Stop-Process -Name chrome -Force"); abre("C:/hmteste/fora/chrome.exe", ["--peso", String(cpus), "12", "40"]); await espera(1500); ps("(Get-Process chrome).PriorityClass = 'Normal'");
  // Nomes novos do menu.
  for (const [id, nome] of [["ajustes", "Otimizar o Windows"], ["partida", "FPS e partidas"], ["guias", "Guia dos jogos"], ["diagnostico", "Resumo"]]) { await ir(id); await espera(1500); const m = String(await js(`document.getElementById("menu")?.innerText ?? ""`)); log(m.includes(nome) ? "MENU ok" : "RUIM MENU", nome); if (id === "ajustes") await foto("menu-otimizar"); }
  // --- jogo que fecha sozinho no meio
  await passo("jogo que fecha sozinho"); const q2 = await ultimaQuando(), cai = abre(CS, ["400", "0", "200", "3", FORA + "cs2-cai.txt", "140"]); const saiu = await new Promise((r) => cai.on("exit", (c, x) => r([c, x]))); const uc = await nova(q2);
  log("o jogo caiu com", saiu, "Windows anotou:", ps("Get-WinEvent -FilterHashtable @{LogName='Application';Id=1000,1001} -MaxEvents 4 -ErrorAction SilentlyContinue | ForEach-Object { '{0} {1} {2}' -f $_.Id, $_.TimeCreated, (($_.Properties | Select-Object -First 8 | ForEach-Object Value) -join ' / ') }").trim());
  log(uc?.fechou ? "FECHOU ok" : "RUIM nao explicou por que o jogo fechou", uc ? resumo(uc).fechou : "sem relatorio"); await ir("partida"); await espera(3500); await foto("jogo-que-caiu");
  await ir("inicio"); await espera(5000); await foto("painel-depois"); await ir("modo-jogo"); await espera(3000); await foto("modo-jogo");
  log("erros de JavaScript nas partidas:", erros.length ? erros : "nenhum");
  // --- o app morre no meio da partida: reaberto, tem de devolver a prioridade do navegador (por fora, sem a janela)
  await passo("app fechando no meio da partida (ultimo)"); const ult = abre(CS, ["60", "0", "200", "3", FORA + "cs2-ultima.txt"]), f2 = new Promise((r) => ult.on("exit", r)); await espera(25000); const pm = prio("chrome");
  ps("Stop-Process -Name hm-boost -Force"); await f2; const semApp = prio("chrome"); abre(process.env.HMB_APP); await espera(20000);
  log(pm === "BelowNormal" && prio("chrome") === "Normal" ? "QUEDA DO APP ok: reaberto, devolveu a prioridade" : "RUIM queda do app", { na_partida: pm, sem_o_app: semApp, reaberto: prio("chrome") });
  ps("Stop-Process -Name chrome, steam, LeagueClient, LeagueClientUx, RiotClientServices -Force -ErrorAction SilentlyContinue"); process.exit(0);
}
process.exit(0);
