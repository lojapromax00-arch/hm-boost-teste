// Quem esta na frente? Olha de fora, como um programa qualquer faria, enquanto o jogo de teste roda.
// foco.exe vigia <segundos> <pid do jogo> <arquivo> ; foco.exe pisca [ms ate a primeira] [quantas] = toma a frente por tempos curtos
#include <windows.h>
#include <atomic>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <thread>
#pragma comment(lib, "user32.lib")
#pragma comment(lib, "winmm.lib")
static double F; static double agora() { LARGE_INTEGER a; QueryPerformanceCounter(&a); return a.QuadPart * 1000.0 / F; }
static void frente(HWND h) { keybd_event(VK_MENU, 0, 0, 0); SetForegroundWindow(h); keybd_event(VK_MENU, 0, KEYEVENTF_KEYUP, 0); }
static void bombeia(double ate) { MSG m; while (agora() < ate) { while (PeekMessageW(&m, 0, 0, 0, PM_REMOVE)) DispatchMessageW(&m); Sleep(1); } }
// O proprio Windows avisa a cada troca (sem entrar em programa nenhum: WINEVENT_OUTOFCONTEXT).
static DWORD alvo = 0; static std::atomic<int> avisos{0}, sumidos{0};
static FILE* trocas = 0; static DWORD desde = 0; static bool saida = false; static char de_quem[MAX_PATH] = "";
// Pela hora do proprio aviso: quanto tempo o jogo ficou sem a frente, e quem tomou.
static void CALLBACK avisa(HWINEVENTHOOK, DWORD, HWND h, LONG, LONG, DWORD, DWORD hora) {
  DWORD p = 0; if (h) GetWindowThreadProcessId(h, &p); if (!p) sumidos++; if (p != alvo) avisos++;
  if (p == alvo) { if (saida) { saida = false; fprintf(trocas, "voltou depois de %lu ms, atraso do aviso %lu ms: %s\n", hora - desde, GetTickCount() - hora, de_quem); fflush(trocas); } return; }
  if (saida) { fprintf(trocas, "  outra troca antes de voltar\n"); return; }
  saida = true; desde = hora; strcpy(de_quem, "(sem nome)"); HANDLE a = p ? OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, p) : 0; DWORD k = MAX_PATH; if (a) { char n[MAX_PATH]; if (QueryFullProcessImageNameA(a, 0, n, &k)) { char* b = strrchr(n, '\\'); strcpy(de_quem, b ? b + 1 : n); } CloseHandle(a); }
}
int main(int argc, char** argv) {
  LARGE_INTEGER q; QueryPerformanceFrequency(&q); F = double(q.QuadPart); timeBeginPeriod(1);
  if (argc > 1 && !strcmp(argv[1], "pisca")) {
    HINSTANCE i = GetModuleHandleW(0); WNDCLASSW c = {}; c.lpfnWndProc = DefWindowProcW; c.hInstance = i; c.lpszClassName = L"HMPISCA"; RegisterClassW(&c);
    HWND h = CreateWindowExW(WS_EX_TOOLWINDOW, L"HMPISCA", L"Pisca", WS_POPUP, 700, 100, 200, 100, 0, 0, i, 0);
    int dur[] = { 30, 60, 120, 250, 500, 900 }; double ini = agora(), antes0 = argc > 2 ? atof(argv[2]) : 20000; int quantas = argc > 3 ? atoi(argv[3]) : 24;
    for (int n = 0; n < quantas; n++) { bombeia(ini + antes0 + n * 7000.0); double t = agora(); ShowWindow(h, SW_SHOW); frente(h); bombeia(t + dur[n % 6]); ShowWindow(h, SW_HIDE); if (n % 3 == 2) { DestroyWindow(h); h = CreateWindowExW(WS_EX_TOOLWINDOW, L"HMPISCA", L"Pisca", WS_POPUP, 700, 100, 200, 100, 0, 0, i, 0); } printf("PISCOU %.1f %d\n", t, dur[n % 6]); fflush(stdout); }
    return 0;
  }
  double fim = agora() + atof(argv[2]) * 1000; DWORD jogo = DWORD(atoi(argv[3])); FILE* f = fopen(argv[4], "w"); trocas = fopen(argv[5], "w");
  // 0 = o jogo, 1 = outro programa, 2 = ninguem (o Windows devolve vazio no meio da troca)
  auto ver = [&](DWORD* pid) { HWND h = GetForegroundWindow(); *pid = 0; if (h) GetWindowThreadProcessId(h, pid); return !*pid ? 2 : *pid == jogo ? 0 : 1; };
  struct V { int passo; std::atomic<int> so_outro{0}, com_vazio{0}; } vs[2]; vs[0].passo = 100; vs[1].passo = 20;
  std::atomic<bool> fecha{false};
  auto olha = [&](V& v) { while (!fecha) { DWORD p; int e = ver(&p); if (e == 1) v.so_outro++; if (e) v.com_vazio++; Sleep(v.passo); } };
  std::thread a([&] { olha(vs[0]); }), b([&] { olha(vs[1]); });
  alvo = jogo; std::thread c([&] { HWINEVENTHOOK k = SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND, 0, avisa, 0, 0, WINEVENT_OUTOFCONTEXT); fprintf(f, "aviso ligado: %d\n", k != 0);
    while (!fecha) { MsgWaitForMultipleObjects(0, 0, FALSE, 100, QS_ALLINPUT); MSG m; while (PeekMessageW(&m, 0, 0, 0, PM_REMOVE)) DispatchMessageW(&m);
      // O aviso da volta as vezes nao vem: se o jogo ja esta na frente, voltou.
      DWORD p = 0; HWND h = GetForegroundWindow(); if (h) GetWindowThreadProcessId(h, &p);
      if (saida && p == alvo) { saida = false; fprintf(trocas, "VISTO de volta depois de %lu ms: %s\n", GetTickCount() - desde, de_quem); fflush(trocas); } } UnhookWinEvent(k); });
  int bv = 0, bs = 0; int antes = 0; double de = agora(); DWORD quem = 0; int base[4] = {};
  // Guarda cada saida da frente: quando, quanto durou, quem, e quantas olhadas de cada vigia pegaram.
  double saiu = 0; bool foraj = false; char lista[4096] = {}; 
  while (agora() < fim) {
    DWORD p; int e = ver(&p); double t = agora();
    if (e != antes || p != quem) {
      if (e && !foraj) { foraj = true; saiu = t; lista[0] = 0; bv = avisos; bs = sumidos; base[0] = vs[0].so_outro; base[1] = vs[0].com_vazio; base[2] = vs[1].so_outro; base[3] = vs[1].com_vazio; }
      if (foraj && antes) { char s[80]; snprintf(s, 80, "%s:%.0fms ", antes == 2 ? "vazio" : "outro", t - de); strncat(lista, s, sizeof lista - strlen(lista) - 1); }
      if (e == 1) { char n[MAX_PATH] = "?"; HANDLE h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, p); DWORD k = MAX_PATH; if (h) { QueryFullProcessImageNameA(h, 0, n, &k); CloseHandle(h); } char* b2 = strrchr(n, '\\'); char s[120]; snprintf(s, 120, "[%s] ", b2 ? b2 + 1 : n); strncat(lista, s, sizeof lista - strlen(lista) - 1); }
      if (!e && foraj) { foraj = false; Sleep(110); fprintf(f, "%.1f fora %.0f ms | 100ms so_outro %d com_vazio %d | 20ms so_outro %d com_vazio %d | aviso %d (janela ja sumida %d) | %s\n", saiu, t - saiu, vs[0].so_outro - base[0], vs[0].com_vazio - base[1], vs[1].so_outro - base[2], vs[1].com_vazio - base[3], avisos - bv, sumidos - bs, lista); fflush(f); e = ver(&p); }
      antes = e; quem = p; de = agora();
    }
    Sleep(1);
  }
  fecha = true; a.join(); b.join(); c.join(); fprintf(f, "avisos no total %d\n", avisos.load()); fclose(f); fclose(trocas); return 0;
}
