import { useMemo, useState } from "react";

export default function Home() {
  const [csrftoken, setCsrftoken] = useState("");
  const [sessionid, setSessionid] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const canGenerate = useMemo(() => {
    return Boolean(csrftoken.trim() && sessionid.trim() && startDate && endDate) && !isBusy;
  }, [csrftoken, sessionid, startDate, endDate, isBusy]);

  async function generate() {
    try {
      if (!csrftoken.trim() || !sessionid.trim() || !startDate || !endDate) {
        alert("Please fill csrftoken, sessionid, start date and end date.");
        return;
      }
      if (endDate < startDate) {
        alert("End date cannot be earlier than start date.");
        return;
      }

      setIsBusy(true);
      setStatus("Generating Excel file…");

      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csrftoken: csrftoken.trim(),
          sessionid: sessionid.trim(),
          startDate,
          endDate,
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `payments_${startDate}_to_${endDate}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);

      setStatus("Done ✅ Download started.");
    } catch (e) {
      setStatus("Error: " + (e?.message || String(e)));
    } finally {
      setIsBusy(false);
    }
  }

  function clearAll() {
    setCsrftoken("");
    setSessionid("");
    setStartDate("");
    setEndDate("");
    setStatus("");
  }

  return (
    <>
      <main className="page">
        <header className="header">
          <div className="brand">
            <div className="logo" aria-hidden="true">⇩</div>
            <div>
              <h1 className="title">Payments Export Portal</h1>
              <p className="subtitle">
                Export payments data to <b>Excel (.xlsx)</b> using your dashboard session.
              </p>
            </div>
          </div>

          <div className="note">
            <b>Note for Sadeeq:</b> Paste your <code>csrftoken</code> and <code>sessionid</code> from Chrome cookies,
            select the date range, then click <b>Generate Excel</b>. This will download one clean Excel file—no PDF,
            no paging stress.
          </div>
        </header>

        <section className="grid">
          <div className="card">
            <h2 className="cardTitle">Session Details</h2>
            <p className="cardHint">
              Get these from: <b>Chrome → F12 → Application → Cookies</b> (revenue.katsinastate.gov.ng)
            </p>

            <div className="field">
              <label className="label">csrftoken</label>
              <input
                className="input"
                value={csrftoken}
                onChange={(e) => setCsrftoken(e.target.value)}
                placeholder="Paste csrftoken here"
                autoComplete="off"
                spellCheck={false}
              />
            </div>

            <div className="field">
              <label className="label">sessionid</label>
              <input
                className="input"
                value={sessionid}
                onChange={(e) => setSessionid(e.target.value)}
                placeholder="Paste sessionid here"
                autoComplete="off"
                spellCheck={false}
              />
            </div>

            <div className="security">
              <span className="badge">Security</span>
              Your tokens are used only for this export request. Don’t share them publicly. If anything feels off, log
              out and log in again to refresh your session.
            </div>
          </div>

          <div className="card">
            <h2 className="cardTitle">Export Filters</h2>
            <p className="cardHint">Pick the date range you want to export.</p>

            <div className="row">
              <div className="field">
                <label className="label">Start date</label>
                <input
                  className="input"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="field">
                <label className="label">End date</label>
                <input
                  className="input"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>

            <div className="actions">
              <button className="btn secondary" onClick={clearAll} disabled={isBusy}>
                Clear
              </button>

              <button className="btn primary" onClick={generate} disabled={!canGenerate}>
                {isBusy ? "Generating…" : "Generate Excel"}
              </button>
            </div>

            <div className="status" role="status" aria-live="polite">
              {status || "Ready."}
            </div>

            <div className="tips">
              <div className="tipTitle">Tips</div>
              <ul className="tipList">
                <li>If export fails, your session may have expired — copy fresh cookies again.</li>
                <li>Large date ranges can take longer. Start with 1–2 days to test.</li>
                <li>The file will download as <code>.xlsx</code> and open directly in Excel.</li>
              </ul>
            </div>
          </div>
        </section>

        <footer className="footer">
          <span>© {new Date().getFullYear()} Payments Export Portal</span>
          <span className="dot">•</span>
          <span className="muted">Built for quick exports (no PDF).</span>
        </footer>
      </main>

      <style jsx>{`
        :global(html, body) {
          padding: 0;
          margin: 0;
          background: #0b0c10;
          color: #e9edf1;
          font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif;
        }

        .page {
          max-width: 1100px;
          margin: 0 auto;
          padding: 28px 16px 40px;
        }

        .header {
          display: flex;
          flex-direction: column;
          gap: 14px;
          margin-bottom: 18px;
        }

        .brand {
          display: flex;
          gap: 14px;
          align-items: center;
        }

        .logo {
          width: 44px;
          height: 44px;
          border-radius: 14px;
          display: grid;
          place-items: center;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.12);
          font-size: 18px;
        }

        .title {
          font-size: 26px;
          line-height: 1.15;
          margin: 0;
        }

        .subtitle {
          margin: 6px 0 0;
          color: rgba(233, 237, 241, 0.75);
          font-size: 14px;
        }

        .note {
          border-radius: 14px;
          padding: 12px 12px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.10);
          color: rgba(233, 237, 241, 0.9);
          font-size: 14px;
          line-height: 1.45;
        }

        code {
          background: rgba(255, 255, 255, 0.09);
          padding: 2px 6px;
          border-radius: 8px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
          font-size: 12px;
        }

        .grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 14px;
        }

        .card {
          border-radius: 18px;
          padding: 16px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.10);
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
        }

        .cardTitle {
          margin: 0 0 6px;
          font-size: 16px;
        }

        .cardHint {
          margin: 0 0 14px;
          color: rgba(233, 237, 241, 0.7);
          font-size: 13px;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 12px;
        }

        .label {
          font-weight: 650;
          font-size: 13px;
          color: rgba(233, 237, 241, 0.85);
        }

        .input {
          width: 100%;
          padding: 11px 12px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(0, 0, 0, 0.35);
          color: #e9edf1;
          outline: none;
        }

        .input:focus {
          border-color: rgba(233, 237, 241, 0.35);
          box-shadow: 0 0 0 4px rgba(233, 237, 241, 0.10);
        }

        .row {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
        }

        .actions {
          display: flex;
          gap: 10px;
          justify-content: flex-end;
          align-items: center;
          margin-top: 8px;
        }

        .btn {
          border: 0;
          border-radius: 12px;
          padding: 10px 14px;
          cursor: pointer;
          font-weight: 650;
          transition: transform 0.02s ease, opacity 0.2s ease;
        }

        .btn:active {
          transform: translateY(1px);
        }

        .btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .primary {
          background: #e9edf1;
          color: #0b0c10;
        }

        .secondary {
          background: rgba(255, 255, 255, 0.10);
          color: #e9edf1;
          border: 1px solid rgba(255, 255, 255, 0.14);
        }

        .status {
          margin-top: 12px;
          padding: 10px 12px;
          border-radius: 12px;
          background: rgba(0, 0, 0, 0.35);
          border: 1px solid rgba(255, 255, 255, 0.10);
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
          font-size: 12px;
          color: rgba(233, 237, 241, 0.9);
          min-height: 40px;
          display: flex;
          align-items: center;
        }

        .security {
          margin-top: 8px;
          padding: 10px 12px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.10);
          color: rgba(233, 237, 241, 0.8);
          font-size: 13px;
          line-height: 1.45;
        }

        .badge {
          display: inline-block;
          margin-right: 8px;
          padding: 2px 8px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          background: rgba(255, 255, 255, 0.08);
          font-size: 12px;
          font-weight: 650;
        }

        .tips {
          margin-top: 12px;
          padding: 12px;
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.10);
        }

        .tipTitle {
          font-weight: 700;
          margin-bottom: 8px;
          font-size: 13px;
          color: rgba(233, 237, 241, 0.9);
        }

        .tipList {
          margin: 0;
          padding-left: 18px;
          color: rgba(233, 237, 241, 0.75);
          font-size: 13px;
          line-height: 1.6;
        }

        .footer {
          margin-top: 16px;
          padding-top: 14px;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: center;
          color: rgba(233, 237, 241, 0.65);
          font-size: 13px;
        }

        .dot {
          opacity: 0.5;
        }

        .muted {
          color: rgba(233, 237, 241, 0.55);
        }

        /* Responsive: two columns on wider screens */
        @media (min-width: 900px) {
          .grid {
            grid-template-columns: 1fr 1fr;
          }
          .row {
            grid-template-columns: 1fr 1fr;
          }
          .title {
            font-size: 30px;
          }
        }
      `}</style>
    </>
  );
}
