// Prize-wheel sounds, synthesised with Web Audio (no audio files).
let ac: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let whoosh: { src: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode } | null = null;

/** Must run inside a click handler: browsers keep audio suspended until a user gesture. */
export function unlock(): void {
  try {
    ac ??= new AudioContext();
    if (ac.state === "suspended") void ac.resume();
    if (!noise) {
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
  } catch {
    ac = null; // no audio support: stay silent
  }
}

function noiseBurst(t: number, freq: number, q: number, peak: number, decay: number) {
  if (!ac || !noise) return;
  const src = ac.createBufferSource();
  const f = ac.createBiquadFilter();
  const g = ac.createGain();
  src.buffer = noise;
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(peak, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  src.connect(f).connect(g).connect(ac.destination);
  src.start(t, Math.random() * 0.5);
  src.stop(t + decay + 0.01);
}

/** The flapper hitting a peg: a bright clack over a short wooden knock. */
export function clack(): void {
  if (!ac) return;
  const t = ac.currentTime;
  noiseBurst(t, 2600 + Math.random() * 600, 4, 0.5, 0.035);
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(220, t);
  o.frequency.exponentialRampToValueAtTime(90, t + 0.03);
  g.gain.setValueAtTime(0.25, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + 0.05);
}

/** Air rushing past the wheel; call setWhoosh(speed 0..1) every frame while spinning. */
export function startWhoosh(): void {
  if (!ac || !noise || whoosh) return;
  const src = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  src.buffer = noise;
  src.loop = true;
  filter.type = "bandpass";
  filter.Q.value = 0.8;
  gain.gain.value = 0;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
  whoosh = { src, gain, filter };
}

export function setWhoosh(speed: number): void {
  if (!ac || !whoosh) return;
  const t = ac.currentTime;
  whoosh.gain.gain.setTargetAtTime(0.14 * speed, t, 0.05);
  whoosh.filter.frequency.setTargetAtTime(350 + 1500 * speed, t, 0.05);
}

export function stopWhoosh(): void {
  if (!ac || !whoosh) return;
  const w = whoosh;
  whoosh = null;
  w.gain.gain.setTargetAtTime(0, ac.currentTime, 0.08);
  w.src.stop(ac.currentTime + 0.5);
}

/** Bell when the wheel stops. */
export function ding(): void {
  if (!ac) return;
  const t = ac.currentTime;
  for (const [freq, peak] of [[1318.5, 0.18], [1975.5, 0.08], [2637, 0.04]] as const) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + 1.5);
  }
}
