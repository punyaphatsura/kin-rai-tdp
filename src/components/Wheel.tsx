"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, type Ref } from "react";
import type { Restaurant } from "@/data/restaurants";
import { ease, indexAt, landingAngle } from "@/lib/wheel";
import { clack, ding, setWhoosh, startWhoosh, stopWhoosh, unlock } from "@/lib/sound";

export type WheelHandle = { spin: () => void };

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

  const spin = useCallback(() => {
    const n = items.length;
    if (spinning.current || !n) return;
    if (!muted) unlock(); // runs inside the click, so the browser lets audio start
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const win = Math.floor(Math.random() * n);
    const start = rot.current;
    const end = landingAngle(start, win, n, reduce ? 1 : 6 + Math.floor(Math.random() * 3), Math.random());
    const dur = reduce ? 600 : 5200 + Math.random() * 1200;
    const vMax = ((end - start) * 4) / dur; // ease-out quart starts at 4x the average speed
    const t0 = performance.now();
    let last = indexAt(start, n);
    let prev = start;
    let prevT = t0;
    let frame = 0;
    spinning.current = true;
    onSpinningChange(true);
    if (!muted) startWhoosh();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      rot.current = start + (end - start) * ease(p);
      const idx = indexAt(rot.current, n);
      if (idx !== last) {
        last = idx;
        if (!muted) clack();
      }
      if (!muted && now > prevT) setWhoosh(Math.min(1, (rot.current - prev) / (now - prevT) / vMax));
      prev = rot.current;
      prevT = now;
      if (++frame % 4 === 0) bulbPhase.current++;
      draw();
      if (p < 1) {
        requestAnimationFrame(step);
        return;
      }
      rot.current = end % (2 * Math.PI);
      spinning.current = false;
      stopWhoosh();
      if (!muted) ding();
      draw();
      onSpinningChange(false);
      onResult(items[win]);
    };
    requestAnimationFrame(step);
  }, [items, muted, draw, onSpinningChange, onResult]);

  useImperativeHandle(ref, () => ({ spin }), [spin]);

  return (
    <div className="stage">
      <svg className="pointer" viewBox="0 0 44 54" aria-hidden="true">
        <path d="M22 52 3 14a19 19 0 1 1 38 0Z" fill="#fffaf2" stroke="#5c1013" strokeWidth="4" />
        <circle cx="22" cy="17" r="6" fill="#c42a1f" />
      </svg>
      <canvas ref={canvas} role="img" aria-label={`${items.length} restaurants on the wheel`} />
      <button id="hub" type="button" onClick={spin} disabled={busy || !items.length}>
        {spinLabel}
      </button>
      {!items.length && <div className="empty">{emptyLabel}</div>}
    </div>
  );
}
