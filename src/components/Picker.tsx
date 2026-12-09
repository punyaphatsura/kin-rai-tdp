"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES,
  DATA_UPDATED,
  KINDS,
  SOURCE_URL,
  TIERS,
  kindOf,
  placesOf,
  restaurants,
  zonesOf,
  type Category,
  type Kind,
  type Restaurant,
  type Tier,
  type Zone,
} from "@/data/restaurants";
import { CAT_TH, KIND_NAME, T, TIER_NAME, TIER_RANGE, type Lang } from "@/i18n";
import Wheel, { type WheelHandle } from "@/components/Wheel";
import { load, save } from "@/lib/storage";
import { isOpen } from "@/lib/hours";

const ZONES: Zone[] = ["East", "West", "Outside", "Cloud 11"];
const ZONE_TH: Record<Zone, string> = { East: "อาคาร East", West: "อาคาร West", Outside: "นอกอาคาร", "Cloud 11": "Cloud 11" };

const toggle = <V,>(set: Set<V>, v: V) => {
  const next = new Set(set);
  if (next.has(v)) next.delete(v);
  else next.add(v);
  return next;
};

export default function Picker() {
  const [lang, setLang] = useState<Lang>(0);
  const [muted, setMuted] = useState(false);
  const [off, setOff] = useState<Set<number>>(new Set());
  const [kinds, setKinds] = useState<Set<Kind>>(new Set());
  const [cats, setCats] = useState<Set<Category>>(new Set());
  const [tiers, setTiers] = useState<Set<Tier>>(new Set());
  const [zones, setZones] = useState<Set<Zone>>(new Set(["East", "West"])); // TDPK itself by default
  const [openOnly, setOpenOnly] = useState(false);
  const [now, setNow] = useState<Date | null>(null); // null until mounted: the page is prerendered, so no clock at build time
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<Restaurant | null>(null);
  const [loaded, setLoaded] = useState(false);
  const wheel = useRef<WheelHandle>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const tr = (k: keyof typeof T) => T[k][lang];

  // Saved preferences live in localStorage, which only exists in the browser.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from localStorage */
    setLang(load<Lang>("tdp-lang", 0) === 1 ? 1 : 0);
    setMuted(load<boolean>("tdp-muted", false) === true);
    setOff(new Set(load<number[]>("tdp-off", [])));
    setLoaded(true);
    setNow(new Date());
    /* eslint-enable react-hooks/set-state-in-effect */
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    document.documentElement.lang = lang ? "en" : "th";
    save("tdp-lang", lang);
    save("tdp-muted", muted);
    save("tdp-off", [...off]);
  }, [lang, muted, off, loaded]);

  const fits = useCallback(
    (r: Restaurant, skip?: "open" | "kind" | "cat" | "tier" | "zone") =>
      !off.has(r.id) &&
      (skip === "open" || !openOnly || !now || isOpen(r, now) !== false) && // unknown hours stay in
      (skip === "kind" || !kinds.size || kinds.has(kindOf(r))) &&
      (skip === "cat" || !cats.size || cats.has(r.category)) &&
      (skip === "tier" || !tiers.size || tiers.has(r.tier)) &&
      (skip === "zone" || !zones.size || zonesOf(r).some((z) => zones.has(z))),
    [off, openOnly, now, kinds, cats, tiers, zones],
  );
  const shown = useMemo(() => restaurants.filter((r) => fits(r)), [fits]);
  const nameOf = useCallback((r: Restaurant) => (lang ? r.name : r.nameTh || r.name), [lang]);

  const onResult = useCallback((r: Restaurant) => {
    setResult(r);
    dialog.current?.showModal();
  }, []);
  const spinAgain = () => {
    dialog.current?.close();
    wheel.current?.spin();
  };
  const setOn = (id: number, on: boolean) => setOff((o) => (on === o.has(id) ? toggle(o, id) : o));

  const group = <V extends string | number>(
    heading: string,
    values: V[],
    sel: Set<V>,
    setSel: (s: Set<V>) => void,
    key: "kind" | "cat" | "tier" | "zone",
    field: (r: Restaurant) => V | V[], // several values when a shop has branches in several zones
    label: (v: V) => React.ReactNode,
  ) => (
    <div className="group">
      <h2>{heading}</h2>
      <div className="pills">
        <button type="button" className="pill" aria-pressed={!sel.size} disabled={spinning} onClick={() => setSel(new Set())}>
          {tr("any")} <span>{restaurants.filter((r) => fits(r, key)).length}</span>
        </button>
        {values.map((v) => {
          const n = restaurants.filter((r) => ([] as V[]).concat(field(r)).includes(v) && fits(r, key)).length;
          return (
            <button
              key={v}
              type="button"
              className="pill"
              aria-pressed={sel.has(v)}
              disabled={spinning || (!n && !sel.has(v))}
              onClick={() => setSel(toggle(sel, v))}
            >
              {label(v)} <span>{n}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="wrap">
      <header>
        <h1>
          {tr("title")}
          <small>{tr("sub")}</small>
        </h1>
        <div className="tools">
          <Link className="navlink" href="/split">{tr("goSplit")}</Link>
          <button type="button" className="mute" aria-pressed={muted} onClick={() => setMuted(!muted)}>
            {muted ? tr("soundOff") : tr("soundOn")}
          </button>
          <div className="lang" role="group" aria-label="Language">
            <button type="button" aria-pressed={lang === 0} onClick={() => setLang(0)}>ไทย</button>
            <button type="button" aria-pressed={lang === 1} onClick={() => setLang(1)}>EN</button>
          </div>
        </div>
      </header>

      <div className="main">
        <section>
          <Wheel
            ref={wheel}
            items={shown}
            label={nameOf}
            spinLabel={tr("spin")}
            emptyLabel={tr("none")}
            muted={muted}
            busy={spinning}
            onSpinningChange={setSpinning}
            onResult={onResult}
          />
          <p className="count" aria-live="polite">
            {shown.length} {tr("onWheel")}
            {off.size > 0 && (
              <>
                {", "}
                {off.size} {tr("takenOff")}
                <button type="button" disabled={spinning} onClick={() => setOff(new Set())}>{tr("putBack")}</button>
              </>
            )}
          </p>
        </section>

        <aside className="side">
          <div className="group">
            <h2>{tr("hours")}</h2>
            <div className="pills">
              {[false, true].map((o) => (
                <button key={String(o)} type="button" className="pill" aria-pressed={openOnly === o} disabled={spinning} onClick={() => setOpenOnly(o)}>
                  {tr(o ? "openNow" : "any")}{" "}
                  <span>{restaurants.filter((r) => fits(r, "open") && (!o || !now || isOpen(r, now) !== false)).length}</span>
                </button>
              ))}
            </div>
          </div>
          {group(tr("kind"), KINDS, kinds, setKinds, "kind", kindOf, (k) => KIND_NAME[k][lang])}
          {group(tr("budget"), TIERS.filter((t) => restaurants.some((r) => r.tier === t)), tiers, setTiers, "tier", (r) => r.tier, (t) => (
            <>
              <b>{TIER_NAME[t][lang]}</b> <i>{TIER_RANGE[t][lang]}</i>
            </>
          ))}
          {group(tr("cat"), CATEGORIES.filter((c) => restaurants.some((r) => r.category === c)), cats, setCats, "cat", (r) => r.category, (c) => (lang ? c : CAT_TH[c]))}
          {group(tr("zone"), ZONES, zones, setZones, "zone", zonesOf, (z) => (lang ? (z === "East" || z === "West" ? `${z} building` : z) : ZONE_TH[z]))}
          <details>
            <summary>{tr("all")}</summary>
            <ul className="list">
              {restaurants.map((r) => (
                <li key={r.id}>
                  <label>
                    <input type="checkbox" checked={!off.has(r.id)} disabled={spinning} onChange={(e) => setOn(r.id, e.target.checked)} />
                    {nameOf(r)}
                    <em>{placesOf(r).join(" · ")}</em>
                  </label>
                </li>
              ))}
            </ul>
          </details>
          <p className="note">
            {tr("source")} {DATA_UPDATED} {tr("from")}{" "}
            <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer">True Digital Park shop directory</a> +{" "}
            <a href="https://www.wongnai.com/" target="_blank" rel="noopener noreferrer">Wongnai</a>. {tr("caveat")}
          </p>
        </aside>
      </div>

      <dialog ref={dialog} aria-labelledby="rName" onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        {result && (
          <div className="ticket">
            <p className="lead">{tr("lead")}</p>
            <h3 id="rName">{nameOf(result)}</h3>
            <p className="alt">
              {[lang ? result.nameTh : result.nameTh && result.nameTh !== result.name ? result.name : "", result.cuisine]
                .filter(Boolean)
                .join(", ")}
            </p>
            <dl className="meta">
              <dt>{tr("where")}</dt>
              <dd>{placesOf(result).join(" · ")}</dd>
              <dt>{tr("cat")}</dt>
              <dd>{lang ? result.category : CAT_TH[result.category]}</dd>
              <dt>{tr("type")}</dt>
              <dd>{KIND_NAME[kindOf(result)][lang]}</dd>
              <dt>{tr("price")}</dt>
              <dd>{TIER_NAME[result.tier][lang]}, {TIER_RANGE[result.tier][lang]}</dd>
              <dt>{tr("hours")}</dt>
              <dd>
                {result.hours || "–"}
                {result.days &&
                  ` (${result.days.map((d) => new Date(2026, 0, 4 + d).toLocaleDateString(lang ? "en-GB" : "th-TH", { weekday: "short" })).join(" ")})`}
              </dd>
            </dl>
            <label className="eat">
              <input type="checkbox" checked={off.has(result.id)} onChange={(e) => setOn(result.id, !e.target.checked)} />
              <span>{tr("eaten")}</span>
            </label>
            <div className="acts">
              <button className="btn go" type="button" onClick={spinAgain} disabled={!shown.length}>{tr("again")}</button>
              <button className="btn ghost" type="button" onClick={() => dialog.current?.close()}>{tr("close")}</button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
