// "Jogo" que anota TODO quadro que desenhou (relogio do Windows, em ms), para conferir quem conta travadinhas por fora.
// quadros.exe <segundos> <cenario> <arquivo> ; cenario 0 = normal, 1 = duas imagens no mesmo programa, 2 = Alt+Tab de 1 s, 3 = normal (com o PC cheio, quem enche e outro programa), 5 = mundo aberto (o tempo normal do quadro muda de lugar em lugar), 6 = troca de resolucao (refaz a imagem aos 70 s e aos 110 s), 7 = menu longo (dos 70 s aos 100 s so o menu, outra imagem, desenha), 8 = a mesma pausa sem menu nenhum, 9 = o menu a uns 20 FPS
// quadros.exe janela = so uma janela, para o Alt+Tab ; quadros.exe peso <fios> <segundos> = enche o processador
#include <windows.h>
#include <d3d11.h>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <thread>
#include <vector>
#pragma comment(lib, "d3d11.lib")
#pragma comment(lib, "user32.lib")
#pragma comment(lib, "winmm.lib")
static HWND menuAberto = 0;
static LRESULT CALLBACK P(HWND h, UINT m, WPARAM w, LPARAM l) { if (menuAberto && h == menuAberto) return DefWindowProcW(h, m, w, l); if (m == WM_CLOSE || m == WM_DESTROY) { PostQuitMessage(0); return 0; } return DefWindowProcW(h, m, w, l); }
static HWND janela(const wchar_t* classe, const wchar_t* nome, int x, int y, int w, int a, DWORD ex) { WNDCLASSW c = {}; c.lpfnWndProc = P; c.hInstance = GetModuleHandleW(0); c.lpszClassName = classe; RegisterClassW(&c); return CreateWindowExW(ex, classe, nome, WS_POPUP | WS_VISIBLE, x, y, w, a, 0, 0, c.hInstance, 0); }
static double F; static double agora() { LARGE_INTEGER a; QueryPerformanceCounter(&a); return a.QuadPart * 1000.0 / F; }
static void frente(HWND h) { keybd_event(VK_MENU, 0, 0, 0); SetForegroundWindow(h); keybd_event(VK_MENU, 0, KEYEVENTF_KEYUP, 0); }
struct Q { double t; unsigned char foi, fora; };
int main(int argc, char** argv) {
  LARGE_INTEGER q; QueryPerformanceFrequency(&q); F = double(q.QuadPart); timeBeginPeriod(1);
  if (argc > 1 && !strcmp(argv[1], "janela")) { janela(L"HMOUTRA", L"Outra janela", 700, 100, 300, 200, 0); MSG m; while (GetMessageW(&m, 0, 0, 0) > 0) DispatchMessageW(&m); return 0; }
  if (argc > 3 && !strcmp(argv[1], "peso")) { if (argc > 4) SetPriorityClass(GetCurrentProcess(), HIGH_PRIORITY_CLASS); double fim = agora() + atof(argv[3]) * 1000; std::vector<std::thread> v; for (int i = 0; i < atoi(argv[2]); i++) v.emplace_back([fim] { volatile double x = 1; while (agora() < fim) for (int k = 0; k < 100000; k++) x = x * 1.0000001 + 0.1; }); for (auto& t : v) t.join(); return 0; }
  int dura = atoi(argv[1]), cen = atoi(argv[2]);
  HWND h = janela(L"HMJ", L"Jogo de teste", 0, 0, 640, 360, WS_EX_TOPMOST), h2 = cen == 1 ? janela(L"HMJ2", L"Segunda imagem", 700, 400, 320, 180, WS_EX_TOPMOST | WS_EX_NOACTIVATE) : 0; frente(h);
  auto desc = [](HWND w) { DXGI_SWAP_CHAIN_DESC d = {}; d.BufferCount = 2; d.BufferDesc.Format = DXGI_FORMAT_R8G8B8A8_UNORM; d.BufferUsage = DXGI_USAGE_RENDER_TARGET_OUTPUT; d.OutputWindow = w; d.SampleDesc.Count = 1; d.Windowed = TRUE; d.SwapEffect = DXGI_SWAP_EFFECT_DISCARD; d.BufferCount = 1; return d; };
  IDXGISwapChain *s = 0, *s2 = 0; ID3D11Device* dev = 0; ID3D11DeviceContext* ctx = 0; auto d = desc(h);
  HRESULT r = D3D11CreateDeviceAndSwapChain(0, D3D_DRIVER_TYPE_HARDWARE, 0, 0, 0, 0, D3D11_SDK_VERSION, &d, &s, &dev, 0, &ctx);
  if (FAILED(r)) r = D3D11CreateDeviceAndSwapChain(0, D3D_DRIVER_TYPE_WARP, 0, 0, 0, 0, D3D11_SDK_VERSION, &d, &s, &dev, 0, &ctx);
  if (FAILED(r)) return 1;
  if (h2) { IDXGIDevice* g = 0; IDXGIAdapter* a = 0; IDXGIFactory* f = 0; dev->QueryInterface(__uuidof(IDXGIDevice), (void**)&g); g->GetAdapter(&a); a->GetParent(__uuidof(IDXGIFactory), (void**)&f); auto e = desc(h2); if (FAILED(f->CreateSwapChain(dev, &e, &s2))) return 2; }
  auto alvoDe = [&](IDXGISwapChain* x) { ID3D11Texture2D* t = 0; x->GetBuffer(0, __uuidof(ID3D11Texture2D), (void**)&t); ID3D11RenderTargetView* v = 0; dev->CreateRenderTargetView(t, 0, &v); return v; };
  ID3D11RenderTargetView *v = alvoDe(s), *v2 = s2 ? alvoDe(s2) : 0;
  int refeita = 0; HWND hm = 0; IDXGISwapChain* sm = 0; ID3D11RenderTargetView* vm = 0; bool menuFoi = false;
  std::vector<Q> qs; qs.reserve(2000000);
  const double tam[] = { 15, 25, 40, 80, 300 }; int qual = 0; double ini = agora(), prox = ini, trava = ini + 45000, seg2 = ini, aba = ini + 48000, volta = 0; long long n = 0; bool sai = false;
  while (!sai) {
    MSG m; while (PeekMessageW(&m, 0, 0, 0, PM_REMOVE)) { if (m.message == WM_QUIT) sai = true; DispatchMessageW(&m); }
    double t = agora(); unsigned char foi = 0;
    if (t >= trava && cen != 2) { while (agora() < t + tam[qual]) Sleep(1); foi = (unsigned char)(qual + 1); qual = (qual + 1) % 5; trava += 7000; }
    if (cen == 6 && refeita < 2 && t >= ini + (refeita ? 110000 : 70000)) {
      ctx->ClearState(); v->Release(); ctx->Flush(); s->Release(); s = 0;
      SetWindowPos(h, HWND_TOPMOST, 0, 0, refeita ? 640 : 800, refeita ? 360 : 600, SWP_SHOWWINDOW);
      IDXGIDevice* g = 0; IDXGIAdapter* a = 0; IDXGIFactory* f = 0; dev->QueryInterface(__uuidof(IDXGIDevice), (void**)&g); g->GetAdapter(&a); a->GetParent(__uuidof(IDXGIFactory), (void**)&f);
      auto e = desc(h); if (FAILED(f->CreateSwapChain(dev, &e, &s))) return 3; f->Release(); a->Release(); g->Release(); v = alvoDe(s); refeita++;
    }
    if (cen == 2 && t >= aba) { HWND o = FindWindowW(L"HMOUTRA", 0); if (o) frente(o); volta = t + 1000; aba += 20000; }
    if (volta && t >= volta) { frente(h); volta = 0; }
    if (cen >= 7 && !menuFoi && t >= ini + 70000) {
      menuFoi = true; hm = janela(L"HMMENU", L"Menu", 0, 0, 640, 360, WS_EX_TOPMOST | WS_EX_NOACTIVATE); menuAberto = hm;
      IDXGIDevice* g = 0; IDXGIAdapter* a = 0; IDXGIFactory* f = 0; dev->QueryInterface(__uuidof(IDXGIDevice), (void**)&g); g->GetAdapter(&a); a->GetParent(__uuidof(IDXGIFactory), (void**)&f);
      auto e = desc(hm); if (FAILED(f->CreateSwapChain(dev, &e, &sm))) return 4; f->Release(); a->Release(); g->Release(); vm = alvoDe(sm);
      while (agora() < ini + 100000) {
        while (PeekMessageW(&m, 0, 0, 0, PM_REMOVE)) DispatchMessageW(&m);
        if (GetForegroundWindow() != h) frente(h);
        float c[4] = { 0.1f, 0.1f, 0.3f, 1 }; ctx->OMSetRenderTargets(1, &vm, 0); ctx->ClearRenderTargetView(vm, c); if (cen != 8) sm->Present(0, 0); Sleep(cen == 9 ? 45 : 25);
      }
      ctx->ClearState(); vm->Release(); ctx->Flush(); sm->Release(); DestroyWindow(hm); prox = agora(); trava = prox + 7000;
    }
    bool fora = GetForegroundWindow() != h; if (fora && !volta) frente(h);
    if (fora) Sleep(20);  // sem o foco, o CS2 desenha devagar
    float cor[4] = { (n % 120) / 120.0f, 0.2f, 0.4f, 1 }; ctx->OMSetRenderTargets(1, &v, 0); ctx->ClearRenderTargetView(v, cor);
    qs.push_back({ agora(), foi, (unsigned char)fora }); s->Present(0, 0); n++;
    if (s2 && agora() >= seg2) { ctx->OMSetRenderTargets(1, &v2, 0); ctx->ClearRenderTargetView(v2, cor); s2->Present(0, 0); seg2 += 100; }
    t = agora(); if (t - ini >= dura * 1000.0) sai = true;
    { const double lugar[] = { 3, 22, 10, 22 }; prox += cen == 5 ? lugar[int((t - ini) / 20000) % 4] : 3.0; } if (prox < t) prox = t; if (prox - t > 2.5) Sleep(1); while (agora() < prox) YieldProcessor();
  }
  FILE* f = fopen(argv[3], "w"); for (auto& x : qs) fprintf(f, "%.3f,%d,%d\n", x.t, x.foi, x.fora); fclose(f); return 0;
}
