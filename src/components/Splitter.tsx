"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { S, type Lang } from "@/i18n";
import { baht, splitBill, type Bill, type DiscountType, type Dish, type Split } from "@/lib/split";
import { promptPayKind } from "@/lib/promptpay";
import { BILL_ID, encodeShare, type Shared } from "@/lib/share";
import { onBillChange } from "@/lib/live";
import { load, save } from "@/lib/storage";
import PayQr from "@/components/PayQr";

const KEY = "tdp-split";
const REMOTE_KEY = "tdp-split-remote"; // { id, key, date } of the stored copy of this bill
const POLL_MS = 30000; // backup only: Realtime pings bring paid ticks within about a second
type Remote = { id: string; key: string; date: string };
// Not crypto.randomUUID: that is missing on plain-http LAN dev URLs.
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const blankDish = (): Dish => ({ id: newId(), name: "", price: "", qty: "1", eaters: [] });
// Fixed ids: this also renders at build time, where random values are not allowed.
const fresh = (): Bill => ({
  people: [
    { id: "p1", name: "" },
    { id: "p2", name: "" },
  ],
  dishes: [{ id: "d1", name: "", price: "", qty: "1", eaters: [] }],
  vat: true,
  service: true,
  discountType: "percent",
  discount: "",
  payerId: "p1",
});
const COLORS = ["#ffc93c", "#ff9aa8", "#7fd1a8", "#9cc4ff", "#ffb072", "#d7b4ff", "#f2e38a", "#8fe3e0"];
const money = (v: string) => v.replace(/[^\d.]/g, "");
const digits = (v: string) => v.replace(/\D/g, "");

/** What friends see: names, amounts, who had what, and where to pay. */
function toShared(bill: Bill, r: Split, lang: Lang, date: string): Shared {
  const ids = bill.people.map((p) => p.id);
  const name = (i: number) => bill.people[i].name.trim() || `${S.person[lang]} ${i + 1}`;
  const payer = ids.indexOf(bill.payerId ?? "");
  return {
    v: 1,
    date,
    total: r.total,
    payer: payer >= 0 ? payer : 0,
    pp: promptPayKind(bill.promptPay ?? "") ? (bill.promptPay ?? "").trim() : "",
    an: (bill.accountName ?? "").trim().slice(0, 80),
    bk: (bill.bank ?? "").trim().slice(0, 120),
    people: bill.people.map((p, i) => ({
      id: p.id,
      n: name(i).slice(0, 60),
      a: r.perPerson[p.id] ?? 0,
      d: bill.dishes.flatMap((d, n): [string, number][] => {
        if (!(parseFloat(d.price) > 0)) return [];
        const eaters = d.eaters.filter((e) => ids.includes(e));
        const sharers = eaters.length ? eaters : ids;
        return sharers.includes(p.id) ? [[(d.name.trim() || `${S.dishes[lang]} ${n + 1}`).slice(0, 80), sharers.length]] : [];
      }),
    })),
  };
}

const today = (lang: Lang) => new Date().toLocaleDateString(lang ? "en-GB" : "th-TH", { day: "numeric", month: "short", year: "numeric" });

function Seg({ value, onChange, label }: { value: DiscountType; onChange: (v: DiscountType) => void; label: string }) {
  return (
    <div className="lang seg" role="group" aria-label={label}>
      <button type="button" aria-pressed={value === "percent"} onClick={() => onChange("percent")}>%</button>
      <button type="button" aria-pressed={value === "amount"} onClick={() => onChange("amount")}>฿</button>
    </div>
  );
}

export default function Splitter() {
  const [lang, setLang] = useState<Lang>(0);
  const [bill, setBill] = useState<Bill>(fresh);
  const [loaded, setLoaded] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [copied, setCopied] = useState("");
  const [qrFor, setQrFor] = useState<string | null>(null);
  const [link, setLink] = useState({ url: "", forBill: "" });
  const [remote, setRemote] = useState<Remote | null>(null);
  const [sync, setSync] = useState<"" | "saving" | "saved" | "failed">("");
  const [notice, setNotice] = useState("");
  const qrDialog = useRef<HTMLDialogElement>(null);
  const latest = useRef<{ bill: Bill; shared: Shared } | null>(null);
  const lastSaved = useRef("");
  const s = (k: keyof typeof S) => S[k][lang];

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from localStorage */
    setLang(load<Lang>("tdp-lang", 0) === 1 ? 1 : 0);
    const saved = load<Bill | null>(KEY, null);
    if (saved && Array.isArray(saved.people) && Array.isArray(saved.dishes)) setBill({ ...fresh(), ...saved });
    const rem = load<Remote | null>(REMOTE_KEY, null);
    if (rem && BILL_ID.test(rem.id) && typeof rem.key === "string") setRemote(rem);
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */

    // Edit link from another device: /split#edit.<id>.<key>
    const m = window.location.hash.match(/^#edit\.([A-Za-z0-9]{10})\.([\w-]{10,64})$/);
    if (!m) return;
    history.replaceState(null, "", window.location.pathname); // keep the key out of the address bar
    void (async () => {
      try {
        const res = await fetch(`/api/bills/${m[1]}/edit`, { headers: { "x-edit-key": m[2] }, cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const data: { bill: Bill; paid: string[] } = await res.json();
        setBill({ ...fresh(), ...data.bill, paid: data.paid });
        setRemote({ id: m[1], key: m[2], date: "" });
        setLink({ url: `${window.location.origin}/pay#${m[1]}`, forBill: "" });
      } catch {
        setNotice(S.openFailed[load<Lang>("tdp-lang", 0) === 1 ? 1 : 0]);
      }
    })();
  }, []);
  useEffect(() => {
    if (!loaded) return;
    document.documentElement.lang = lang ? "en" : "th";
    save("tdp-lang", lang);
    save(KEY, bill);
    save(REMOTE_KEY, remote);
  }, [lang, bill, remote, loaded]);

  const r = useMemo(() => splitBill(bill), [bill]);
  const up = (patch: Partial<Bill>) => setBill((b) => ({ ...b, ...patch }));
  const upDish = (id: string, patch: Partial<Dish>) =>
    setBill((b) => ({ ...b, dishes: b.dishes.map((d) => (d.id === id ? { ...d, ...patch } : d)) }));
  const idx = (id: string) => bill.people.findIndex((p) => p.id === id);
  const nameOf = (i: number) => bill.people[i]?.name.trim() || `${s("person")} ${i + 1}`;
  const color = (i: number) => COLORS[i % COLORS.length];
  const hasDiscount = parseFloat(bill.discount) > 0;
  const payerId = bill.people.some((p) => p.id === bill.payerId) ? bill.payerId : bill.people[0]?.id;
  const ppValid = !!promptPayKind(bill.promptPay ?? "");
  const paid = new Set(bill.paid ?? []);
  const receipt = parseFloat(bill.receipt ?? "");
  const receiptDiff = Number.isFinite(receipt) ? r.total - Math.round(receipt * 100) : null;

  const copy = async (text: string, tag: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(tag);
      setTimeout(() => setCopied(""), 1600);
    } catch {
      /* clipboard refused: the text is still on screen */
    }
  };
  const summary = () =>
    [
      `${s("total")}: ${baht(r.total)}`,
      ...bill.people.map((p, i) => `${nameOf(i)}: ${baht(r.perPerson[p.id] ?? 0)}${p.id === payerId ? ` (${s("paidRestaurant")})` : ""}`),
      ...(ppValid ? [`${s("to")}: ${bill.promptPay}${bill.accountName ? ` (${bill.accountName})` : ""}`] : []),
      ...(bill.bank ? [bill.bank] : []),
    ].join("\n");
  // Ticking "paid" or typing the receipt total doesn't change what friends owe, so it doesn't stale the link.
  const billKey = JSON.stringify({ ...bill, paid: undefined, receipt: undefined });
  const canShare = r.total > 0 && (ppValid || !!bill.bank?.trim());
  const shared = useMemo(() => toShared(bill, r, lang, remote?.date ?? ""), [bill, r, lang, remote?.date]);
  useEffect(() => {
    latest.current = { bill, shared };
  });

  const putBill = (rem: Remote, body: { bill: Bill; shared: Shared }) =>
    fetch(`/api/bills/${rem.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "x-edit-key": rem.key },
      body: JSON.stringify(body),
    });

  const shareLink = async () => {
    const date = remote?.date || today(lang);
    const body = { bill: { ...bill, paid: undefined }, shared: toShared(bill, r, lang, date) };
    let id = "";
    try {
      if (remote && (await putBill({ ...remote, date }, body)).ok) id = remote.id;
      else {
        const res = await fetch("/api/bills", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (res.ok) {
          const made: { id: string; key: string } = await res.json();
          id = made.id;
          setRemote({ id: made.id, key: made.key, date });
        }
      }
    } catch {
      /* offline or no database: fall back to a link that carries the bill */
    }
    if (id) lastSaved.current = billKey;
    const url = `${window.location.origin}/pay#${id || (await encodeShare(body.shared))}`;
    setLink({ url, forBill: billKey });
    setNotice(id ? "" : s("linkOnly"));
    if (navigator.share) {
      try {
        await navigator.share({ title: s("title"), text: s("shareHint"), url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return; // they closed the share sheet
      }
    }
    void copy(url, "link");
  };

  // Stored bill: save edits shortly after typing stops, so friends see new amounts.
  useEffect(() => {
    if (!remote || !latest.current || billKey === lastSaved.current) return;
    const timer = setTimeout(async () => {
      const now = latest.current;
      if (!now) return;
      setSync("saving");
      try {
        const res = await putBill(remote, { bill: { ...now.bill, paid: undefined }, shared: now.shared });
        if (!res.ok) throw new Error(String(res.status));
        lastSaved.current = billKey;
        setSync("saved");
      } catch {
        setSync("failed");
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [billKey, remote]);

  // Stored bill: pick up friends' "I've paid" ticks live, with a slow refresh as backup.
  useEffect(() => {
    if (!remote) return;
    const refresh = async () => {
      try {
        const res = await fetch(`/api/bills/${remote.id}`, { cache: "no-store" });
        if (!res.ok) return;
        const data: { paid: string[] } = await res.json();
        setBill((b) => (JSON.stringify(b.paid ?? []) === JSON.stringify(data.paid) ? b : { ...b, paid: data.paid }));
      } catch {
        /* try again on the next ping or tick */
      }
    };
    const stop = onBillChange(remote.id, () => void refresh());
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, POLL_MS);
    return () => {
      stop();
      clearInterval(timer);
    };
  }, [remote]);

  const setPaid = async (personId: string, value: boolean) => {
    up({ paid: value ? [...paid, personId] : [...paid].filter((x) => x !== personId) });
    if (!remote) return;
    try {
      const res = await fetch(`/api/bills/${remote.id}/paid`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personId, paid: value }),
      });
      if (res.ok) {
        const data: { paid: string[] } = await res.json();
        up({ paid: data.paid });
      }
    } catch {
      /* stays ticked here; the next refresh shows the stored state */
    }
  };
  const editUrl = remote ? `${typeof window === "undefined" ? "" : window.location.origin}/split#edit.${remote.id}.${remote.key}` : "";

  const openQr = (id: string) => {
    setQrFor(id);
    qrDialog.current?.showModal();
  };

  return (
    <div className="wrap split">
      <header>
        <h1>
          {s("title")}
          <small>{s("sub")}</small>
        </h1>
        <div className="tools">
          <Link className="navlink" href="/">{s("back")}</Link>
          <div className="lang" role="group" aria-label="Language">
            <button type="button" aria-pressed={lang === 0} onClick={() => setLang(0)}>ไทย</button>
            <button type="button" aria-pressed={lang === 1} onClick={() => setLang(1)}>EN</button>
          </div>
        </div>
      </header>

      <div className="main">
        <section className="form">
          <div className="group">
            <h2>{s("people")}</h2>
            <ul className="people">
              {bill.people.map((p, i) => (
                <li key={p.id}>
                  <span className="dot" style={{ background: color(i) }} aria-hidden="true">{nameOf(i).slice(0, 1)}</span>
                  <input
                    id={`person-${p.id}`}
                    aria-label={`${s("person")} ${i + 1}`}
                    placeholder={`${s("person")} ${i + 1}`}
                    value={p.name}
                    onChange={(e) => up({ people: bill.people.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)) })}
                  />
                  <button
                    type="button"
                    className="x"
                    aria-label={`${s("remove")} ${nameOf(i)}`}
                    disabled={bill.people.length <= 1}
                    onClick={() =>
                      up({
                        people: bill.people.filter((x) => x.id !== p.id),
                        dishes: bill.dishes.map((d) => ({ ...d, eaters: d.eaters.filter((e) => e !== p.id) })),
                        paid: (bill.paid ?? []).filter((x) => x !== p.id),
                      })
                    }
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className="add" onClick={() => up({ people: [...bill.people, { id: newId(), name: "" }] })}>
              + {s("addPerson")}
            </button>
          </div>

          <div className="group">
            <h2>{s("dishes")}</h2>
            {!bill.dishes.length && <p className="hint">{s("emptyDishes")}</p>}
            <ul className="dishes">
              {bill.dishes.map((d, n) => (
                <li key={d.id} className="dish">
                  <div className="row">
                    <input id={`dish-${d.id}`} aria-label={`${s("dish")} ${n + 1}`} placeholder={s("dish")} value={d.name} onChange={(e) => upDish(d.id, { name: e.target.value })} />
                    <button type="button" className="x" aria-label={`${s("remove")} ${d.name || n + 1}`} onClick={() => up({ dishes: bill.dishes.filter((x) => x.id !== d.id) })}>
                      ×
                    </button>
                  </div>
                  <div className="nums">
                    <label>
                      <span>{s("priceLabel")}</span>
                      <input id={`price-${d.id}`} className="price" inputMode="decimal" placeholder="0" value={d.price} onChange={(e) => upDish(d.id, { price: money(e.target.value) })} />
                    </label>
                    <label>
                      <span>{s("qty")}</span>
                      <input id={`qty-${d.id}`} className="price" inputMode="numeric" placeholder="1" value={d.qty ?? "1"} onChange={(e) => upDish(d.id, { qty: digits(e.target.value) })} />
                    </label>
                    <label>
                      <span>{s("itemDiscount")}</span>
                      <input id={`idisc-${d.id}`} className="price" inputMode="decimal" placeholder="0" value={d.itemDiscount ?? ""} onChange={(e) => upDish(d.id, { itemDiscount: money(e.target.value) })} />
                    </label>
                    <Seg value={d.itemDiscountType ?? "percent"} onChange={(v) => upDish(d.id, { itemDiscountType: v })} label={s("itemDiscount")} />
                  </div>
                  <p className="who">{s("whoAte")}</p>
                  <div className="pills">
                    {bill.people.map((p, i) => (
                      <button
                        key={p.id}
                        type="button"
                        className="pill"
                        aria-pressed={d.eaters.includes(p.id)}
                        onClick={() => upDish(d.id, { eaters: d.eaters.includes(p.id) ? d.eaters.filter((e) => e !== p.id) : [...d.eaters, p.id] })}
                      >
                        <span className="dot sm" style={{ background: color(i) }} aria-hidden="true" />
                        {nameOf(i)}
                      </button>
                    ))}
                  </div>
                  {hasDiscount && (
                    <label className="check">
                      <input type="checkbox" checked={!!d.noDiscount} onChange={(e) => upDish(d.id, { noDiscount: e.target.checked })} />
                      {s("noDiscount")}
                    </label>
                  )}
                </li>
              ))}
            </ul>
            <button type="button" className="add" onClick={() => up({ dishes: [...bill.dishes, blankDish()] })}>
              + {s("addDish")}
            </button>
          </div>

          <div className="group">
            <h2>{s("charges")}</h2>
            <label className="check">
              <input type="checkbox" checked={bill.service} onChange={(e) => up({ service: e.target.checked })} />
              {s("service")}
            </label>
            <label className="check">
              <input type="checkbox" checked={bill.vat} onChange={(e) => up({ vat: e.target.checked })} />
              {s("vat")}
            </label>
            <div className="disc">
              <label htmlFor="discount">{s("discount")}</label>
              <input id="discount" className="price" inputMode="decimal" placeholder="0" value={bill.discount} onChange={(e) => up({ discount: money(e.target.value) })} />
              <Seg value={bill.discountType} onChange={(v) => up({ discountType: v })} label={s("discount")} />
            </div>
          </div>

          <div className="group fields">
            <h2>{s("pay")}</h2>
            <label>
              <span>{s("payer")}</span>
              <select id="payer" value={payerId} onChange={(e) => up({ payerId: e.target.value })}>
                {bill.people.map((p, i) => (
                  <option key={p.id} value={p.id}>{nameOf(i)}</option>
                ))}
              </select>
            </label>
            <label>
              <span>{s("promptPay")}</span>
              <input
                id="promptpay"
                inputMode="numeric"
                autoComplete="off"
                placeholder="08x-xxx-xxxx"
                value={bill.promptPay ?? ""}
                aria-invalid={!!bill.promptPay && !ppValid}
                aria-describedby="promptpay-hint"
                onChange={(e) => up({ promptPay: e.target.value.replace(/[^\d-\s]/g, "") })}
              />
              {bill.promptPay && !ppValid && <small id="promptpay-hint" className="bad">{s("promptPayBad")}</small>}
            </label>
            <label>
              <span>{s("accountName")}</span>
              <input id="account-name" value={bill.accountName ?? ""} onChange={(e) => up({ accountName: e.target.value })} />
            </label>
            <label>
              <span>{s("bank")}</span>
              <input id="bank" placeholder={s("bankHint")} value={bill.bank ?? ""} onChange={(e) => up({ bank: e.target.value })} />
            </label>
          </div>
        </section>

        <aside className="receipt-col">
          <div className="ticket receipt">
            <p className="lead">{s("receipt")}</p>
            <dl className="sums">
              <dt>{s("subtotal")}</dt>
              <dd>{baht(r.food)}</dd>
              {r.discount > 0 && (
                <>
                  <dt>{s("discount")}</dt>
                  <dd>−{baht(r.discount)}</dd>
                </>
              )}
              {bill.service && (
                <>
                  <dt>{s("service")}</dt>
                  <dd>{baht(r.service)}</dd>
                </>
              )}
              {bill.vat && (
                <>
                  <dt>{s("vat")}</dt>
                  <dd>{baht(r.vat)}</dd>
                </>
              )}
            </dl>
            <p className="grand">
              <span>{s("total")}</span>
              <strong>{baht(r.total)}</strong>
            </p>
            <div className="check-total">
              <label htmlFor="receipt-total">{s("receiptTotal")}</label>
              <input id="receipt-total" className="price" inputMode="decimal" placeholder="0.00" value={bill.receipt ?? ""} onChange={(e) => up({ receipt: money(e.target.value) })} />
            </div>
            {receiptDiff !== null && bill.receipt && (
              <p className={receiptDiff === 0 ? "verdict ok" : "verdict bad"} aria-live="polite">
                {receiptDiff === 0 ? `✓ ${s("match")}` : `✗ ${s("off")} ${baht(Math.abs(receiptDiff))}`}
              </p>
            )}

            <p className="lead each">{s("each")}</p>
            <ul className="owes">
              {bill.people.map((p, i) => {
                const amount = r.perPerson[p.id] ?? 0;
                const isPayer = p.id === payerId;
                return (
                  <li key={p.id} className={paid.has(p.id) ? "done" : ""}>
                    <span className="dot sm" style={{ background: color(i) }} aria-hidden="true" />
                    <span className="nm">
                      {nameOf(i)}
                      {isPayer && <em>{s("paidRestaurant")}</em>}
                    </span>
                    <strong>{baht(amount)}</strong>
                    {!isPayer && amount > 0 && (
                      <span className="pay">
                        <label className="paid">
                          <input
                            type="checkbox"
                            checked={paid.has(p.id)}
                            onChange={(e) => setPaid(p.id, e.target.checked)}
                          />
                          {s("paidBack")}
                        </label>
                        {ppValid && (
                          <button type="button" className="qrbtn" onClick={() => openQr(p.id)} aria-label={`${s("showQr")} ${nameOf(i)}`}>
                            {s("showQr")}
                          </button>
                        )}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            {!ppValid && <p className="hint ink">{s("noQr")}</p>}
            {r.leftover > 0 && r.absorberId && (
              <p className="hint ink">
                {s("leftover")} {nameOf(idx(r.absorberId))} ({baht(r.leftover)})
              </p>
            )}
            <div className="share">
              <button type="button" className="btn go" onClick={shareLink} disabled={!canShare}>
                {copied === "link" ? s("linkCopied") : s("share")}
              </button>
              <p className="hint ink">{canShare ? s("shareHint") : s("shareNeedsPay")}</p>
              {notice && <p className="hint ink" role="status">{notice}</p>}
              {link.url && (
                <>
                  <label className="hint ink" htmlFor="share-link">
                    {remote && link.url.endsWith(remote.id) ? s("linkLabel") : link.forBill === billKey ? s("linkLabel") : s("shareStale")}
                  </label>
                  <input id="share-link" readOnly value={link.url} onFocus={(e) => e.target.select()} />
                </>
              )}
              {remote && link.url.endsWith(remote.id) && (
                <>
                  <p className="hint ink" role="status">
                    {s("autoSync")}
                    {sync && ` (${sync === "saving" ? s("saving") : sync === "saved" ? s("saved") : s("saveFailed")})`}
                  </p>
                  <label className="hint ink" htmlFor="edit-link">{s("editLink")}</label>
                  <input id="edit-link" readOnly value={editUrl} onFocus={(e) => e.target.select()} />
                  <button type="button" className="btn ghost" onClick={() => copy(editUrl, "edit")}>
                    {copied === "edit" ? s("copied") : s("copyEdit")}
                  </button>
                </>
              )}
            </div>
            <div className="acts">
              <button type="button" className="btn ghost" onClick={() => copy(summary(), "summary")}>{copied === "summary" ? s("copied") : s("copy")}</button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  if (!confirmReset) {
                    setConfirmReset(true);
                    setTimeout(() => setConfirmReset(false), 3000);
                    return;
                  }
                  setBill({ ...fresh(), promptPay: bill.promptPay, accountName: bill.accountName, bank: bill.bank });
                  setRemote(null); // the stored copy stays reachable from its links; the next share makes a new one
                  setLink({ url: "", forBill: "" });
                  setNotice("");
                  setSync("");
                  setConfirmReset(false);
                }}
              >
                {confirmReset ? s("resetSure") : s("reset")}
              </button>
            </div>
          </div>
        </aside>
      </div>

      <dialog ref={qrDialog} aria-labelledby="qr-name" onClick={(e) => e.target === qrDialog.current && qrDialog.current.close()} onClose={() => setQrFor(null)}>
        {qrFor && idx(qrFor) >= 0 && ppValid && (
          <div className="ticket qr-ticket">
            <p className="lead">{s("scan")}</p>
            <h3 id="qr-name">{nameOf(idx(qrFor))}</h3>
            <p className="qr-amount">{baht(r.perPerson[qrFor] ?? 0)}</p>
            <PayQr id={bill.promptPay ?? ""} satang={r.perPerson[qrFor] ?? 0} label={`PromptPay ${baht(r.perPerson[qrFor] ?? 0)}`} />
            <dl className="meta">
              <dt>{s("to")}</dt>
              <dd>
                {bill.accountName || nameOf(idx(payerId ?? ""))}
                <br />
                {bill.promptPay}
              </dd>
              {bill.bank && (
                <>
                  <dt>{s("bank")}</dt>
                  <dd>{bill.bank}</dd>
                </>
              )}
            </dl>
            <div className="acts qr-acts">
              <button type="button" className="btn go" onClick={() => copy(((r.perPerson[qrFor] ?? 0) / 100).toFixed(2), "amount")}>
                {copied === "amount" ? s("copied") : s("copyAmount")}
              </button>
              <button type="button" className="btn ghost" onClick={() => copy(digits(bill.promptPay ?? ""), "id")}>
                {copied === "id" ? s("copied") : s("copyId")}
              </button>
              {bill.bank && (
                <button type="button" className="btn ghost" onClick={() => copy(bill.bank ?? "", "bank")}>
                  {copied === "bank" ? s("copied") : s("copyBank")}
                </button>
              )}
              <button type="button" className="btn ghost" onClick={() => qrDialog.current?.close()}>{s("close")}</button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
