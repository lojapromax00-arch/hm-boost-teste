// Mede o uso de um programa que acabou de abrir: o numero pronto da biblioteca e a conta pelo tempo acumulado.
use std::collections::HashMap;
use std::time::{Duration, Instant};
use sysinfo::{ProcessRefreshKind, ProcessesToUpdate, System, UpdateKind};
fn main() {
    let n = std::thread::available_parallelism().map_or(1, |n| n.get());
    if std::env::args().nth(1).as_deref() == Some("peso") {
        let t = Instant::now();
        let v: Vec<_> = (0..n).map(|_| std::thread::spawn(move || { let mut x = 1.0f64; while t.elapsed() < Duration::from_secs(14) { for _ in 0..200000 { x = std::hint::black_box(x * 1.0000001 + 0.1); } } })).collect();
        for x in v { let _ = x.join(); }
        std::thread::sleep(Duration::from_secs(60));
        return;
    }
    println!("nucleos {n}, ligado ha {} s", System::uptime());
    for passo in [2u64, 5] {
        let mut s = System::new();
        let tipo = ProcessRefreshKind::nothing().with_exe(UpdateKind::OnlyIfNotSet).with_cpu();
        let mut antes: HashMap<(u32, u64), u64> = HashMap::new();
        let mut leu = Instant::now();
        let mut filho: Option<(std::process::Child, Instant)> = None;
        for i in 0..(24 / passo + 3) {
            std::thread::sleep(Duration::from_secs(passo));
            let t = Instant::now();
            s.refresh_processes_specifics(ProcessesToUpdate::All, true, tipo);
            let vao = leu.elapsed().as_millis() as f64; leu = Instant::now();
            let agora: HashMap<(u32, u64), u64> = s.processes().iter().map(|(p, x)| ((p.as_u32(), x.start_time()), x.accumulated_cpu_time())).collect();
            if let Some((f, quando)) = &filho {
                let p = s.process(sysinfo::Pid::from_u32(f.id())).unwrap();
                let k = (f.id(), p.start_time());
                let minha = (agora[&k] - antes.get(&k).copied().unwrap_or(0)) as f64 / vao / n as f64 * 100.0;
                println!("passo {passo} s | aberto ha {:.1} s | pronto {:.1}% | conta {:.1}% | leitura {} ms", quando.elapsed().as_secs_f32(), p.cpu_usage() / n as f32, minha, t.elapsed().as_millis());
            }
            antes = agora;
            if i == 2 { filho = Some((std::process::Command::new(std::env::current_exe().unwrap()).arg("peso").spawn().unwrap(), Instant::now())); }
        }
        if let Some((mut f, _)) = filho { let _ = f.kill(); }
    }
}
