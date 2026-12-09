const TAU = 2 * Math.PI;
const POINTER = -Math.PI / 2; // pointer sits at the top of the wheel

/** Index of the wedge under the pointer when the wheel is rotated by `angle` with `n` wedges. */
export function indexAt(angle: number, n: number): number {
  const a = (((POINTER - angle) % TAU) + TAU) % TAU;
  return Math.floor(a / (TAU / n)) % n;
}

/** Final rotation that lands wedge `win` under the pointer after at least `turns` full turns past `start`. */
export function landingAngle(start: number, win: number, n: number, turns: number, jitter: number): number {
  const seg = TAU / n;
  const base = POINTER - (win + 0.15 + 0.7 * jitter) * seg; // stay off wedge edges
  return base + TAU * (Math.ceil((start - base) / TAU) + turns);
}

/** Ease-out quart: fast start, long slow finish like a real wheel. */
export const ease = (p: number) => 1 - (1 - p) ** 4;
