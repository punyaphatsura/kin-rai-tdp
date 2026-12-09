"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, type Ref } from "react";
import type { Restaurant } from "@/data/restaurants";
import { EASE_K, ease, indexAt, landingAngle } from "@/lib/wheel";
import { clack, ding, setWhoosh, startWhoosh, stopWhoosh, unlock } from "@/lib/sound";

export type WheelHandle = { spin: () => void };

const TAU = 2 * Math.PI;
const MIN_FLICK = 0.008; // rad/ms (~1.3 turns/s): a slower release just leaves the wheel where it was dragged
const MAX_SPEED = 0.12; // rad/ms (~19 turns/s), the cap for stacked flicks
const FRICTION = 1e-5; // rad/ms²: lower = longer coast; the button (0.03-0.04) runs ~7.5-10 s
const MIN_MS = 3000;
const MAX_MS = 15000;
const WHOOSH_FULL = 0.04; // rad/ms that plays the whoosh at full volume

const WEDGE = [
  ["#fffaf2", "#2a0d0d"],
  ["#ffc93c", "#2a0d0d"],
  ["#ff9aa8", "#2a0d0d"],
  ["#2f8f63", "#fffaf2"],
] as const;

export default function Wheel({
  ref,
  items,
  label,
  spinLabel,
  emptyLabel,
  muted,
  busy,
  onSpinningChange,
  onResult,
}: {
  ref?: Ref<WheelHandle>;
  items: Restaurant[];
  label: (r: Restaurant) => string;
  spinLabel: string;
  emptyLabel: string;
  muted: boolean;
  busy: boolean;
  onSpinningChange: (s: boolean) => void;
  onResult: (r: Restaurant) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const rot = useRef(0);
  const spinning = useRef(false);
  const bulbPhase = useRef(0);
  const drag = useRef<{ a: number; sum: number; idx: number; trail: [number, number][] } | null>(null);
  const speed = useRef(0); // signed rad/ms, so a mid-spin flick can add to it
  const run = useRef(0); // bumped by each (re)start so the older animation loop stops

  const draw = useCallback(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const s = cv.clientWidth;
    const dpr = window.devicePixelRatio || 1;
    if (!s) return;
    if (cv.width !== Math.round(s * dpr)) cv.width = cv.height = Math.round(s * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, s, s);
    const c = s / 2;
    const R0 = c - 4;
    const rimW = Math.max(18, s * 0.055);
    const r = R0 - rimW;
    const rim = getComputedStyle(cv).getPropertyValue("--rim").trim() || "#5c1013";
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(c, c, R0, 0, 7);
    ctx.fill();
    const n = items.length;
    const seg = n ? (2 * Math.PI) / n : 0;
    items.forEach((rest, i) => {
      let ci = i % 4;
      if (i === n - 1 && n > 1 && ci === 0) ci = 2; // last wedge must not match the first
      const [bg, fg] = WEDGE[ci];
      const a0 = rot.current + i * seg;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, r, a0, a0 + seg);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (n > 90) return; // too thin to label
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(a0 + seg / 2);
      const fs = Math.max(11, Math.min(17, r * seg * 0.55, s / 34));
      ctx.font = `500 ${fs}px ${getComputedStyle(cv).getPropertyValue("--font-body") || "sans-serif"}`;
      ctx.fillStyle = fg;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      let text = label(rest);
      while (ctx.measureText(text).width > r * 0.68 && text.length > 3) text = text.slice(0, -2) + "…";
      ctx.fillText(text, r - 12, 0);
      ctx.restore();
    });
    const nb = Math.max(16, Math.round(s / 26));
    for (let i = 0; i < nb; i++) {
      const a = (i / nb) * 2 * Math.PI;
      const lit = spinning.current ? (i + bulbPhase.current) % 3 === 0 : i % 2 === 0;
      ctx.fillStyle = lit ? "#fff1b8" : "#b4873a";
      ctx.beginPath();
      ctx.arc(c + Math.cos(a) * (R0 - rimW / 2), c + Math.sin(a) * (R0 - rimW / 2), rimW * 0.22, 0, 7);
      ctx.fill();
    }
  }, [items, label]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ro = new ResizeObserver(draw);
    ro.observe(cv);
    void document.fonts?.ready.then(draw);
    return () => ro.disconnect();
  }, [draw]);

  /** Spin from the current angle at `vel` rad/ms (signed). A flick mid-spin restarts from here with the added speed.
   *  Speed only shapes the motion: the winner is drawn at random on every (re)start. No `vel` = the button. */
  const spin = useCallback((vel?: number) => {
    const n = items.length;
    if (!n || (vel === undefined && spinning.current)) return;
    if (!muted) unlock(); // runs inside the click, so the browser lets audio start
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const v = vel ?? 0.03 + Math.random() * 0.01;
    const sp = Math.min(MAX_SPEED, Math.max(MIN_FLICK, Math.abs(v)));
    const dir = v < 0 ? -1 : 1;
    const win = Math.floor(Math.random() * n);
    const start = rot.current;
    // constant friction stops speed sp after EASE_K·sp/2a ms; pick turns to match, then time it to open at exactly sp
    const target = Math.min(MAX_MS, Math.max(MIN_MS, (EASE_K * sp) / (2 * FRICTION)));
    const end = landingAngle(start, win, n, reduce ? 1 : Math.max(1, Math.floor((sp * target) / EASE_K / TAU)), Math.random(), dir);
    const dur = reduce ? 600 : (EASE_K * Math.abs(end - start)) / sp;
    const t0 = performance.now();
    const me = ++run.current;
    let last = indexAt(start, n);
    let prev = start;
    let prevT = t0;
    let frame = 0;
    speed.current = dir * sp;
    spinning.current = true;
    onSpinningChange(true);
    if (!muted) startWhoosh();
    const step = (now: number) => {
      if (me !== run.current) return; // a newer flick took over
      const p = Math.min(1, (now - t0) / dur);
      rot.current = start + (end - start) * ease(p);
      const idx = indexAt(rot.current, n);
      if (idx !== last) {
        last = idx;
        if (!muted) clack();
      }
      if (now > prevT) speed.current = (rot.current - prev) / (now - prevT);
      if (!muted) setWhoosh(Math.min(1, Math.abs(speed.current) / WHOOSH_FULL));
      prev = rot.current;
      prevT = now;
      if (++frame % 4 === 0) bulbPhase.current++;
      draw();
      if (p < 1) {
        requestAnimationFrame(step);
        return;
      }
      rot.current = end % TAU;
      speed.current = 0;
      spinning.current = false;
      stopWhoosh();
      if (!muted) ding();
      draw();
      onSpinningChange(false);
      onResult(items[win]);
    };
    requestAnimationFrame(step);
  }, [items, muted, draw, onSpinningChange, onResult]);

  useImperativeHandle(ref, () => ({ spin: () => spin() }), [spin]);

  const angleOf = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2);
  };
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!items.length) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!muted) unlock();
    drag.current = { a: angleOf(e), sum: 0, idx: indexAt(rot.current, items.length), trail: [[e.timeStamp, 0]] };
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const a = angleOf(e);
    const delta = ((((a - d.a + Math.PI) % TAU) + TAU) % TAU) - Math.PI; // shortest way round, so crossing ±π doesn't jump
    d.a = a;
    d.sum += delta;
    d.trail = [...d.trail.filter(([t]) => t > e.timeStamp - 100), [e.timeStamp, d.sum]];
    if (spinning.current) return; // mid-spin the hand only measures a flick; the wheel keeps its own motion
    rot.current += delta;
    const idx = indexAt(rot.current, items.length);
    if (idx !== d.idx) {
      d.idx = idx;
      if (!muted) clack();
    }
    draw();
  };
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const recent = d.trail.filter(([t]) => t > e.timeStamp - 100); // empty if the pointer rested before letting go
    const [t0, s0] = recent[0] ?? [e.timeStamp, d.sum];
    const hand = e.type === "pointerup" && e.timeStamp > t0 ? (d.sum - s0) / (e.timeStamp - t0) : 0;
    if (Math.abs(hand) >= MIN_FLICK) spin((spinning.current ? speed.current : 0) + hand);
  };

  return (
    <div className="stage">
      <svg className="pointer" viewBox="0 0 44 54" aria-hidden="true">
        <path d="M22 52 3 14a19 19 0 1 1 38 0Z" fill="#fffaf2" stroke="#5c1013" strokeWidth="4" />
        <circle cx="22" cy="17" r="6" fill="#c42a1f" />
      </svg>
      <canvas
        ref={canvas}
        role="img"
        aria-label={`${items.length} restaurants on the wheel`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />
      <button id="hub" type="button" onClick={() => spin()} disabled={busy || !items.length}>
        {spinLabel}
      </button>
      {!items.length && <div className="empty">{emptyLabel}</div>}
    </div>
  );
}
