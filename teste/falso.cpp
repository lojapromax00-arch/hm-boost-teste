// Programa de mentira. O nome do .exe diz o papel: steam.exe guarda o localconfig na memoria e regrava ao sair com
// -shutdown, como a Steam; os outros ficam abertos com uma janela pequena. "--peso N L D": N fios ocupados por L s a cada D s.
#include <windows.h>
#include <string>
#include <thread>
#include <vector>
#include <cstdlib>
#pragma comment(lib, "user32.lib")
static std::string le(const std::string& p) { std::string r; HANDLE h = CreateFileA(p.c_str(), GENERIC_READ, 3, 0, OPEN_EXISTING, 0, 0); if (h == INVALID_HANDLE_VALUE) return r; char b[65536]; DWORD n; while (ReadFile(h, b, sizeof b, &n, 0) && n) r.append(b, n); CloseHandle(h); return r; }
static void grava(const std::string& p, const std::string& t) { HANDLE h = CreateFileA(p.c_str(), GENERIC_WRITE, 1, 0, CREATE_ALWAYS, 0, 0); if (h == INVALID_HANDLE_VALUE) return; DWORD n; WriteFile(h, t.data(), (DWORD)t.size(), &n, 0); CloseHandle(h); }
static LRESULT CALLBACK P(HWND h, UINT m, WPARAM w, LPARAM l) { if (m == WM_CLOSE || m == WM_DESTROY) { PostQuitMessage(0); return 0; } return DefWindowProcW(h, m, w, l); }
int WINAPI wWinMain(HINSTANCE hi, HINSTANCE, PWSTR, int) {
  wchar_t w[600]; GetModuleFileNameW(0, w, 600); std::string eu; for (wchar_t* c = w; *c; c++) eu += (char)towlower(*c);
  bool steam = eu.find("\\steam.exe") != std::string::npos; std::string cfg = "C:\\Program Files (x86)\\Steam\\userdata\\11111111\\config\\localconfig.vdf";
  HANDLE fim = CreateEventW(0, TRUE, FALSE, L"Global\\HMSteamFalsa"); 
  if (steam && __argc > 1 && std::wstring(__wargv[1]) == L"-shutdown") { SetEvent(fim); return 0; }
  std::string memoria; if (steam) { ResetEvent(fim); memoria = le(cfg); }
  int peso = 0, liga = 0, ciclo = 1; for (int i = 1; i + 3 < __argc; i++) if (std::wstring(__wargv[i]) == L"--peso") { peso = _wtoi(__wargv[i + 1]); liga = _wtoi(__wargv[i + 2]); ciclo = _wtoi(__wargv[i + 3]); }
  ULONGLONG t0 = GetTickCount64();
  for (int i = 0; i < peso; i++) std::thread([=] { volatile double x = 1; for (;;) { if ((GetTickCount64() - t0) / 1000 % ciclo < (ULONGLONG)liga) { for (int k = 0; k < 200000; k++) x = x * 1.0000001 + 0.1; } else Sleep(20); } }).detach();
  WNDCLASSW c = {}; c.lpfnWndProc = P; c.hInstance = hi; c.lpszClassName = L"HMF"; RegisterClassW(&c);
  CreateWindowExW(WS_EX_NOACTIVATE, L"HMF", L"Programa de teste", WS_OVERLAPPEDWINDOW | WS_VISIBLE, 40, 40, 260, 120, 0, 0, hi, 0);
  MSG m; for (;;) {
    if (steam && WaitForSingleObject(fim, 0) == WAIT_OBJECT_0) { Sleep(1500); grava(cfg, memoria); return 0; }
    while (PeekMessageW(&m, 0, 0, 0, PM_REMOVE)) { if (m.message == WM_QUIT) return 0; DispatchMessageW(&m); }
    Sleep(50);
  }
}
