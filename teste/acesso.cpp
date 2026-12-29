// Duas perguntas sobre os programas abertos:
// 1) que acesso o programa <dono> guarda sobre cada um dos outros (o jogo de mentira entra na conta);
// 2) com o acesso minimo do Windows (o do Gerenciador de Tarefas) sai o mesmo resultado que com o acesso de ler memoria?
#include <windows.h>
#include <tlhelp32.h>
#include <psapi.h>
#include <cstdio>
#include <map>
#include <string>
#include <vector>
#pragma comment(lib, "advapi32.lib")
#pragma comment(lib, "psapi.lib")
typedef LONG(NTAPI* Consulta)(ULONG, void*, ULONG, ULONG*);
typedef LONG(NTAPI* DoProcesso)(HANDLE, ULONG, void*, ULONG, ULONG*);
struct Item { void* objeto; ULONG_PTR pid, valor; ULONG acesso; USHORT origem, tipo; ULONG atributos, reservado; };
struct Lista { ULONG_PTR quantos, reservado; Item itens[1]; };
struct Texto { USHORT tamanho, maximo; wchar_t* texto; };
static std::map<DWORD, std::wstring> nomes;
static void privilegio() {
  HANDLE t; if (!OpenProcessToken(GetCurrentProcess(), TOKEN_ADJUST_PRIVILEGES | TOKEN_QUERY, &t)) return;
  TOKEN_PRIVILEGES p{}; p.PrivilegeCount = 1; p.Privileges[0].Attributes = SE_PRIVILEGE_ENABLED;
  LookupPrivilegeValueW(nullptr, L"SeDebugPrivilege", &p.Privileges[0].Luid); AdjustTokenPrivileges(t, FALSE, &p, 0, nullptr, nullptr); CloseHandle(t);
}
static std::wstring caminho(HANDLE h, DWORD& erro) { std::vector<wchar_t> b(32768); DWORD n = 32768; if (!QueryFullProcessImageNameW(h, 0, b.data(), &n)) { erro = GetLastError(); return L""; } erro = 0; return std::wstring(b.data(), n); }
static std::wstring caminho_antigo(HANDLE h) { wchar_t b[1024]{}; GetModuleFileNameExW(h, nullptr, b, 1024); return b; }
static std::wstring linha(DoProcesso f, HANDLE h, LONG& r) { std::vector<BYTE> b(65536); ULONG n = 0; r = f(h, 60, b.data(), (ULONG)b.size(), &n); if (r < 0) return L""; auto* t = (Texto*)b.data(); return std::wstring(t->texto, t->tamanho / 2); }
int wmain(int argc, wchar_t** argv) {
  if (argc < 2) return 2;
  privilegio();
  HMODULE nt = GetModuleHandleW(L"ntdll.dll");
  auto consulta = (Consulta)GetProcAddress(nt, "NtQuerySystemInformation"); auto dele = (DoProcesso)GetProcAddress(nt, "NtQueryInformationProcess");
  HANDLE f = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0); PROCESSENTRY32W e{}; e.dwSize = sizeof e;
  for (BOOL ok = Process32FirstW(f, &e); ok; ok = Process32NextW(f, &e)) nomes[e.th32ProcessID] = e.szExeFile;
  // 1) acessos guardados
  HANDLE meu = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, GetCurrentProcessId());
  std::vector<BYTE> b(1 << 22); ULONG n = 0; LONG r;
  while ((r = consulta(64, b.data(), (ULONG)b.size(), &n)) == (LONG)0xC0000004) b.resize(b.size() * 2);
  wprintf(L"lista de acessos: %08lx\n", r);
  auto* l = (Lista*)b.data(); USHORT tipo = 0;
  for (ULONG_PTR i = 0; i < l->quantos; i++) if (l->itens[i].pid == GetCurrentProcessId() && l->itens[i].valor == (ULONG_PTR)meu) tipo = l->itens[i].tipo;
  int total = 0, leem = 0;
  for (auto& [pid, nome] : nomes) for (int a = 1; a < argc; a++) if (!_wcsicmp(nome.c_str(), argv[a])) {
    HANDLE d = OpenProcess(PROCESS_DUP_HANDLE, FALSE, pid); if (!d) { wprintf(L"%ls %lu: nao abriu, erro %lu\n", nome.c_str(), pid, GetLastError()); continue; }
    int t = 0, m = 0;
    for (ULONG_PTR i = 0; i < l->quantos; i++) { auto& x = l->itens[i]; if (x.pid != pid || x.tipo != tipo) continue;
      HANDLE c = nullptr; if (!DuplicateHandle(d, (HANDLE)x.valor, GetCurrentProcess(), &c, PROCESS_QUERY_LIMITED_INFORMATION, FALSE, 0)) continue;
      DWORD alvo = GetProcessId(c); CloseHandle(c); bool le = x.acesso & PROCESS_VM_READ; t++; m += le;
      wprintf(L"  %ls %lu -> %ls %lu acesso 0x%06lx%ls\n", nome.c_str(), pid, nomes.count(alvo) ? nomes[alvo].c_str() : L"?", alvo, x.acesso, le ? L" LE MEMORIA" : L""); }
    wprintf(L"DONO %ls %lu: %d programas abertos, %d com permissao de ler a memoria\n", nome.c_str(), pid, t, m); total += t; leem += m; CloseHandle(d); }
  wprintf(L"TOTAL %d acessos, %d de ler memoria\n", total, leem);
  // 2) minimo x antigo
  int abriu = 0, negou = 0, tempos = 0, memoria = 0, disco = 0, igual = 0, dif = 0, so_minimo = 0, linhas = 0, sem = 0;
  for (auto& [pid, nome] : nomes) { if (!pid) continue;
    HANDLE m = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid); if (!m) { negou++; wprintf(L"  minimo negado: %ls %lu erro %lu\n", nome.c_str(), pid, GetLastError()); continue; } abriu++;
    FILETIME x[4]; tempos += GetProcessTimes(m, x, x + 1, x + 2, x + 3) != 0; IO_COUNTERS io; disco += GetProcessIoCounters(m, &io) != 0;
    PROCESS_MEMORY_COUNTERS_EX c{}; bool mem = GetProcessMemoryInfo(m, (PROCESS_MEMORY_COUNTERS*)&c, sizeof c) != 0; memoria += mem;
    if (!mem) wprintf(L"  memoria falhou: %ls erro %lu\n", nome.c_str(), GetLastError());
    DWORD erro; std::wstring novo = caminho(m, erro), velho; LONG q; std::wstring lc = linha(dele, m, q); linhas += q >= 0;
    if (HANDLE v = OpenProcess(PROCESS_QUERY_INFORMATION | PROCESS_VM_READ, FALSE, pid)) { velho = caminho_antigo(v); CloseHandle(v); }
    if (novo.empty()) { sem++; wprintf(L"  sem caminho: %ls erro %lu, antigo '%ls'\n", nome.c_str(), erro, velho.c_str()); }
    else if (velho.empty()) so_minimo++;
    else if (!_wcsicmp(novo.c_str(), velho.c_str())) igual++;
    else { dif++; wprintf(L"  caminho diferente: %ls | %ls\n", novo.c_str(), velho.c_str()); }
    if (!_wcsicmp(nome.c_str(), L"hmteste.exe")) wprintf(L"JOGO linha de comando: %ls\n", lc.c_str());
    CloseHandle(m); }
  wprintf(L"MINIMO abriu %d negou %d | tempos %d memoria %d disco %d linha %d | caminho igual %d diferente %d so no minimo %d sem %d\n", abriu, negou, tempos, memoria, disco, linhas, igual, dif, so_minimo, sem);
  return 0;
}
