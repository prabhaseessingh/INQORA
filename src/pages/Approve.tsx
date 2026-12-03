import { useEffect, useState } from "react";
import { Wordmark } from "../components/Logo";
import { ensureUser } from "../lib/firebase";
import { decide, watchApprovals, type Approval } from "../lib/approvals";
import { ApprovalCard } from "./Console";

/** Phone view of the approval queue. Opened from the console's QR code; installable as an app. */
export default function Approve() {
  const pair = new URLSearchParams(location.search).get("pair") || (() => {
    try { return localStorage.getItem("inqora.pairId"); } catch { return null; }
  })();
  const [ready, setReady] = useState(false);
  const [list, setList] = useState<Approval[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!pair) return;
    try { localStorage.setItem("inqora.pairId", pair); } catch { /* storage unavailable */ }
    let off = () => {};
    ensureUser()
      .then((u) => {
        if (!u) throw new Error("Could not sign in.");
        setReady(true);
        off = watchApprovals(pair, setList);
      })
      .catch((e) => setErr(String(e?.message ?? e)));
    return () => off();
  }, [pair]);

  const pending = list.filter((a) => a.status === "pending");
  const history = list.filter((a) => a.status !== "pending").slice(0, 8);

  return (
    <div className="phone">
      <header className="phone-top">
        <Wordmark size={22} />
        <span className={`pill ${pending.length ? "pill-warn" : ""}`}>{pending.length} pending</span>
      </header>
      {!pair && (
        <div className="empty-card">
          <b>Pair this phone first</b>
          <p className="dim small">Open the console on your computer, go to <b>Approvals</b>, and scan the QR code.</p>
        </div>
      )}
      {err && <div className="err">{err}</div>}
      {pair && ready && (
        <>
          <h1 className="phone-h">Agent approvals</h1>
          <p className="dim small">High-risk actions from your INQORA console wait here until you decide.</p>
          {pending.length > 1 && (
            <div className="phone-batch">
              <button className="btn btn-danger" onClick={() => decide(pair, pending.map((a) => a.id), "approved", "phone")}>Approve all {pending.length}</button>
              <button className="btn btn-ghost" onClick={() => decide(pair, pending.map((a) => a.id), "rejected", "phone")}>Reject all</button>
            </div>
          )}
          {!pending.length && <div className="empty-card dim">You're all caught up.</div>}
          {pending.map((a) => <ApprovalCard key={a.id} a={a} pair={pair} on="phone" />)}
          {history.length > 0 && <div className="panel-title" style={{ marginTop: 28 }}>Recent</div>}
          {history.map((a) => <ApprovalCard key={a.id} a={a} pair={pair} on="phone" />)}
        </>
      )}
      <footer className="phone-foot dim small">Add to Home Screen to install. Decisions sync to the console instantly.</footer>
    </div>
  );
}
