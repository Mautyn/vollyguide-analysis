import { invoke } from "@tauri-apps/api/core";
import { createRoot } from "react-dom/client";
import { useRef, useState } from "react";

type Report = {
  threads: number | null;
  devices: { name: string; mib: number }[];
  error: string | null;
};

function Hardware() {
  const panel = useRef<HTMLDialogElement>(null);
  const [report, setReport] = useState<Report>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function check() {
    setBusy(true);
    setError("");
    setReport(undefined);
    try {
      setReport(await invoke<Report>("diagnostics"));
    } catch {
      setError(
        "Nie udało się uruchomić diagnostyki. Sprawdź instalację VollyGuide Desktop.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        disabled={busy}
        onClick={() => {
          panel.current?.showModal();
          void check();
        }}
      >
        Sprzęt
      </button>
      <dialog ref={panel} aria-labelledby="hardware-title">
        <small style={{ color: "var(--lime)" }}>VOLLYGUIDE DESKTOP · 0.1</small>
        <h2 id="hardware-title">Sprzęt i analiza AI</h2>
        <section role="status">
          {busy && <p>Sprawdzam sterownik CUDA…</p>}
          {error && <p>{error}</p>}
          {report && (
            <>
              <p>Wątki logiczne CPU · {report.threads ?? "brak danych"}</p>
              {report.devices.map(({ name, mib }, i) => (
                <p key={i}>
                  <b>{name}</b>
                  <br />
                  {mib} MiB VRAM · wykryto przez CUDA
                </p>
              ))}
              <p>
                {report.error ||
                  (!report.devices.length && "Nie wykryto urządzeń CUDA.")}
              </p>
            </>
          )}
        </section>
        <hr style={{ border: "1px solid var(--line)" }} />
        <h3>Analiza meczu · CPU</h3>
        <p>
          Obecna wersja analizuje film lokalnie przez TensorFlow.js i
          WebAssembly. Diagnostyka sprawdza widoczność GPU. Przyspieszenie
          analizy przez CUDA jest w przygotowaniu.
        </p>
        <button disabled={busy} onClick={check}>
          Sprawdź ponownie
        </button>
        <button className="primary" onClick={() => panel.current?.close()}>
          Zamknij
        </button>
      </dialog>
    </>
  );
}
const host = document.createElement("div");
document.getElementById("help")!.before(host);
createRoot(host).render(<Hardware />);
