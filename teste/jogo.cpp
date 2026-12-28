// "Jogo" de teste: desenha a 120 quadros por segundo e trava 300 ms aos 60, 90 e 120 s. Anota o que fez de verdade.
#include <windows.h>
#include <d3d11.h>
#include <cstdio>
#include <cstdlib>
#pragma comment(lib, "d3d11.lib")
#pragma comment(lib, "user32.lib")
#pragma comment(lib, "winmm.lib")
static LRESULT CALLBACK P(HWND h, UINT m, WPARAM w, LPARAM l) { if (m == WM_CLOSE || m == WM_DESTROY) { PostQuitMessage(0); return 0; } return DefWindowProcW(h, m, w, l); }
int main(int argc, char** argv) {
  int dura = argc > 1 ? atoi(argv[1]) : 150; double alvo = argc > 3 ? atof(argv[3]) : 120.0, carga = argc > 4 ? atof(argv[4]) : 0; const char* onde = argc > 5 ? argv[5] : "C:\\hmteste\\saida\\jogo.txt"; int quebra = argc > 6 ? atoi(argv[6]) : 0, congela = argc > 7 ? atoi(argv[7]) : 0; bool cheia = argc > 2 && atoi(argv[2]) == 1;
  // Quem abre o teste (node) desliga o relatorio de erros dos filhos; um jogo de verdade nao herda isso.
  SetErrorMode(0);
  WNDCLASSW c = {}; c.lpfnWndProc = P; c.hInstance = GetModuleHandleW(0); c.lpszClassName = L"HMJ"; RegisterClassW(&c);
  HWND h = CreateWindowExW(WS_EX_TOPMOST, L"HMJ", L"Jogo de teste", WS_POPUP | WS_VISIBLE, 0, 0, GetSystemMetrics(0), GetSystemMetrics(1), 0, 0, c.hInstance, 0);
  keybd_event(VK_MENU, 0, 0, 0); SetForegroundWindow(h); keybd_event(VK_MENU, 0, KEYEVENTF_KEYUP, 0);
  DXGI_SWAP_CHAIN_DESC d = {}; d.BufferCount = 2; d.BufferDesc.Format = DXGI_FORMAT_R8G8B8A8_UNORM; d.BufferUsage = DXGI_USAGE_RENDER_TARGET_OUTPUT;
  d.OutputWindow = h; d.SampleDesc.Count = 1; d.Windowed = TRUE; d.SwapEffect = DXGI_SWAP_EFFECT_FLIP_DISCARD; d.Flags = DXGI_SWAP_CHAIN_FLAG_ALLOW_MODE_SWITCH;
  IDXGISwapChain* s = 0; ID3D11Device* dev = 0; ID3D11DeviceContext* ctx = 0; const char* tipo = "placa";
  HRESULT r = D3D11CreateDeviceAndSwapChain(0, D3D_DRIVER_TYPE_HARDWARE, 0, 0, 0, 0, D3D11_SDK_VERSION, &d, &s, &dev, 0, &ctx);
  if (FAILED(r)) { tipo = "processador"; r = D3D11CreateDeviceAndSwapChain(0, D3D_DRIVER_TYPE_WARP, 0, 0, 0, 0, D3D11_SDK_VERSION, &d, &s, &dev, 0, &ctx); }
  FILE* f = fopen(onde, "w");
  if (FAILED(r)) { fprintf(f, "sem D3D11 %08lx\n", r); fclose(f); return 1; }
  fprintf(f, "desenha pelo %s\n", tipo); fflush(f);
  // Tela cheia exclusiva: o jogo fica com o monitor so para ele. Sem placa de video o Windows pode recusar; o arquivo diz.
  if (cheia) { HRESULT e = s->SetFullscreenState(TRUE, 0); s->ResizeBuffers(0, 0, 0, DXGI_FORMAT_UNKNOWN, DXGI_SWAP_CHAIN_FLAG_ALLOW_MODE_SWITCH); BOOL ta = FALSE; s->GetFullscreenState(&ta, 0); fprintf(f, "exclusiva pedida %08lx, ficou %d\n", e, ta); fflush(f); }
  ID3D11Texture2D* t = 0; s->GetBuffer(0, __uuidof(ID3D11Texture2D), (void**)&t); ID3D11RenderTargetView* v = 0; dev->CreateRenderTargetView(t, 0, &v);
  timeBeginPeriod(1);
  // Quantas voltas cabem em 1 ms nesta maquina: o trabalho por quadro fica fixo.
  double voltas = 0; { LARGE_INTEGER q0, c0, c1; QueryPerformanceFrequency(&q0); double melhor = 1e9; for (int r = 0; r < 20; r++) { QueryPerformanceCounter(&c0); volatile double x = 1; for (int i = 0; i < 1000000; i++) x = x * 1.0000001 + 0.1; QueryPerformanceCounter(&c1); double ms = double(c1.QuadPart - c0.QuadPart) / q0.QuadPart * 1000; if (ms < melhor) melhor = ms; } voltas = 1000000 / melhor; }
  LARGE_INTEGER q, a, ini, prox; QueryPerformanceFrequency(&q); QueryPerformanceCounter(&ini); prox = ini;
  long long total = 0, noSeg = 0; int seg = 0, travas = 0; bool sai = false;
  while (!sai) {
    MSG m; while (PeekMessageW(&m, 0, 0, 0, PM_REMOVE)) { if (m.message == WM_QUIT) sai = true; DispatchMessageW(&m); }
    // Conta de verdade no processador, como um jogo faz a cada quadro.
    if (carga > 0) { volatile double x = 1; for (int i = 0, n = int(carga * voltas); i < n; i++) x = x * 1.0000001 + 0.1; }
    float cor[4] = { (total % 120) / 120.0f, 0.2f, 0.4f, 1 }; ctx->OMSetRenderTargets(1, &v, 0); ctx->ClearRenderTargetView(v, cor); s->Present(0, 0); total++; noSeg++;
    QueryPerformanceCounter(&a); double passou = double(a.QuadPart - ini.QuadPart) / q.QuadPart;
    if (int(passou) != seg) { bool fr = GetForegroundWindow() == h; if (!fr) { keybd_event(VK_MENU, 0, 0, 0); SetForegroundWindow(h); keybd_event(VK_MENU, 0, KEYEVENTF_KEYUP, 0); } fprintf(f, "%d %lld %s\n", seg, noSeg, fr ? "na frente" : "atras"); fflush(f); seg = int(passou); noSeg = 0; if (seg == 60 || seg == 90 || seg == 120) { Sleep(300); travas++; } }
    if (congela && passou >= congela) { congela = 0; fprintf(f, "congelou 12 s de proposito aos %d\n", int(passou)); fflush(f); Sleep(12000); }
    if (passou >= dura) sai = true;
    if (quebra && passou >= quebra) { fprintf(f, "quebrou de proposito\n"); fclose(f); int* nada = 0; *nada = 1; }
    prox.QuadPart += (long long)(q.QuadPart / alvo); QueryPerformanceCounter(&a); if (prox.QuadPart < a.QuadPart) prox = a;
    double falta = double(prox.QuadPart - a.QuadPart) / q.QuadPart; if (falta > 0.003) Sleep(DWORD(falta * 1000) - 1);
    do QueryPerformanceCounter(&a); while (a.QuadPart < prox.QuadPart);
  }
  if (cheia) { BOOL ta = FALSE; s->GetFullscreenState(&ta, 0); fprintf(f, "exclusiva no fim %d\n", ta); s->SetFullscreenState(FALSE, 0); }
  QueryPerformanceCounter(&a); double tudo = double(a.QuadPart - ini.QuadPart) / q.QuadPart;
  fprintf(f, "TOTAL %lld quadros em %.1f s = %.1f FPS, %d travas\n", total, tudo, total / tudo, travas); fclose(f); return 0;
}
