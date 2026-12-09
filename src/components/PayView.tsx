"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { P, S, type Lang } from "@/i18n";
import { baht } from "@/lib/split";
import { BILL_ID, decodeShare, validShared, type Shared } from "@/lib/share";
import { onBillChange } from "@/lib/live";
import { load, save } from "@/lib/storage";
import PayQr from "@/components/PayQr";

const COLORS = ["#ffc93c", "#ff9aa8", "#7fd1a8", "#9cc4ff", "#ffb072", "#d7b4ff", "#f2e38a", "#8fe3e0"];
const POLL_MS = 30000; // backup only: Realtime pings bring changes within about a second

/**
 * What a friend sees from a shared link: pick your name, get your QR.
 * /pay#<10-char id> loads the bill from the database (live paid status);
 * /pay#z… carries the whole bill in the link (works without the database).
 */
export default function PayView() {
  const [lang, setLang] = useState<Lang>(0);
  const [bill, setBill] = useState<Shared | null | undefined>(undefined); // undefined = still loading
  const [dbId, setDbId] = useState<string | null>(null);
  const [paid, setPaid] = useState<string[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [me, setMe] = useState<number | null>(null);
  const [copied, setCopied] = useState("");
  const p = (k: keyof typeof P) => P[k][lang];
  const s = (k: keyof typeof S) => S[k][lang];
  const meKey = (hash: string) => `tdp-me-${hash.slice(1, 40)}`; // remembers who you picked for this bill

  const fetchBill = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/bills/${id}`, { cache: "no-store" });
      if (res.status === 404) return setBill(null);
      if (!res.ok) return setLoadFailed(true);
      const data: { shared: unknown; paid: unknown } = await res.json();
      if (!validShared(data.shared)) return setBill(null);
      setBill(data.shared);
      setPaid(Array.isArray(data.paid) ? data.paid.filter((x): x is string => typeof x === "string") : []);
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- reads browser-only state once */
    setLang(load<Lang>("tdp-lang", 0) === 1 ? 1 : 0);
    /* eslint-enable react-hooks/set-state-in-effect */
    const read = async () => {
      const hash = window.location.hash;
      const raw = hash.slice(1);
      const id = BILL_ID.test(raw) ? raw : null;
      setDbId(id);
      setBill(undefined);
      if (id) await fetchBill(id);
      else setBill(await decodeShare(hash));
      setMe(load<number | null>(meKey(hash), null));
    };
    void read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [fetchBill]);

  // Database bills: reload the moment the payer edits or someone ticks paid.
  useEffect(() => (dbId ? onBillChange(dbId, () => void fetchBill(dbId)) : undefined), [dbId, fetchBill]);
  // …and every 30 s in case the live connection dropped.
  useEffect(() => {
    if (!dbId) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void fetchBill(dbId);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [dbId, fetchBill]);

  useEffect(() => {
    document.documentElement.lang = lang ? "en" : "th";
    save("tdp-lang", lang);
  }, [lang]);

  const pick = (i: number | null) => {
    setMe(i);
    save(meKey(window.location.hash), i);
  };
  const copy = async (text: string, tag: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(tag);
      setTimeout(() => setCopied(""), 1600);
    } catch {
      /* clipboard refused (e.g. plain-http page): the text is still on screen */
    }
  };
  const markPaid = async (personId: string, value: boolean) => {
    if (!dbId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/bills/${dbId}/paid`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personId, paid: value }),
      });
      if (res.ok) {
        const data: { paid: string[] } = await res.json();
        setPaid(data.paid);
      }
    } finally {
      setBusy(false);
    }
  };

  // A remembered pick can point at a person who was since removed or became the payer.
  const valid = bill && me !== null && me < bill.people.length && me !== bill.payer;
  const person = valid ? bill.people[me] : null;
  const isPaid = (i: number) => !!dbId && !!bill?.people[i]?.id && paid.includes(bill.people[i].id!);

  return (
    <div className="wrap pay-page">
      <header>
        <h1>
          {p("title")}
          {bill && (
            <small>
              {p("billOf")} {bill.date}, {s("total")} {baht(bill.total)}
            </small>
          )}
        </h1>
        <div className="lang" role="group" aria-label="Language">
          <button type="button" aria-pressed={lang === 0} onClick={() => setLang(0)}>ไทย</button>
          <button type="button" aria-pressed={lang === 1} onClick={() => setLang(1)}>EN</button>
        </div>
      </header>

      {bill === undefined && !loadFailed && <p className="count">{p("loading")}</p>}
      {loadFailed && !bill && <p className="pay-note">{p("loadFailed")}</p>}
      {bill === null && <p className="pay-note">{p("bad")}</p>}

      {bill && !person && (
        <section>
          <h2 className="group-title">{p("who")}</h2>
          <ul className="whois">
            {bill.people.map((x, i) => (
              <li key={x.id ?? i}>
                <button type="button" onClick={() => pick(i)} disabled={i === bill.payer}>
                  <span className="dot" style={{ background: COLORS[i % COLORS.length] }} aria-hidden="true">{x.n.slice(0, 1)}</span>
                  <span className="nm">{x.n}</span>
                  {i === bill.payer ? (
                    <em>{s("paidRestaurant")}</em>
                  ) : (
                    <>
                      {isPaid(i) && <em className="paid-tag">✓ {p("paidMark")}</em>}
                      <strong>{baht(x.a)}</strong>
                    </>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {bill && person && me !== null && (
        <section>
          <div className="ticket pay-ticket">
            <p className="lead">{p("youOwe")}</p>
            <h3>{person.n}</h3>
            <p className="qr-amount">{baht(person.a)}</p>
            {isPaid(me) && <p className="verdict ok">✓ {p("paidMark")}</p>}
            {person.a > 0 && bill.pp && !isPaid(me) && <PayQr id={bill.pp} satang={person.a} label={`PromptPay ${baht(person.a)}`} />}
            {person.a > 0 && bill.pp && !isPaid(me) && <p className="hint ink">{s("scan")}</p>}
            {person.a === 0 && <p className="hint ink">{p("nothing")}</p>}
            {person.a > 0 && !bill.pp && <p className="hint ink">{p("noPromptPay")}</p>}
            <dl className="meta">
              <dt>{s("to")}</dt>
              <dd>
                {bill.an || bill.people[bill.payer].n}
                {bill.pp && (
                  <>
                    <br />
                    {bill.pp}
                  </>
                )}
              </dd>
              {bill.bk && (
                <>
                  <dt>{s("bank")}</dt>
                  <dd>{bill.bk}</dd>
                </>
              )}
              {person.d.length > 0 && (
                <>
                  <dt>{p("had")}</dt>
                  <dd>
                    <ul className="had">
                      {person.d.map(([dish, n], k) => (
                        <li key={k}>
                          <span>{dish}</span>
                          {n > 1 && <span>{p("sharedWith")} {n}</span>}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </>
              )}
            </dl>
            {person.a > 0 && !isPaid(me) && (
              <div className="acts qr-acts">
                <button type="button" className="btn ghost" onClick={() => copy((person.a / 100).toFixed(2), "amount")}>
                  {copied === "amount" ? s("copied") : s("copyAmount")}
                </button>
                {bill.pp ? (
                  <button type="button" className="btn ghost" onClick={() => copy(bill.pp.replace(/\D/g, ""), "id")}>
                    {copied === "id" ? s("copied") : s("copyId")}
                  </button>
                ) : (
                  bill.bk && (
                    <button type="button" className="btn ghost" onClick={() => copy(bill.bk, "bank")}>
                      {copied === "bank" ? s("copied") : s("copyBank")}
                    </button>
                  )
                )}
              </div>
            )}
            {dbId && person.id && person.a > 0 && (
              <div className="acts single">
                <button type="button" className={isPaid(me) ? "btn ghost" : "btn go"} disabled={busy} onClick={() => markPaid(person.id!, !isPaid(me))}>
                  {isPaid(me) ? p("undoPaid") : p("iPaid")}
                </button>
              </div>
            )}
          </div>
          <p className="count">
            <button type="button" className="textlink" onClick={() => pick(null)}>{p("notMe")}</button>
          </p>
        </section>
      )}

      <p className="count">
        <Link className="textlink" href="/split">{p("own")}</Link>
      </p>
    </div>
  );
}
