/**
 * Web: tonos suaves generados con Web Audio (sin archivos).
 */
export type Cue = 'correct' | 'wrong' | 'achievement' | 'end';

const NOTES: Record<Cue, [number, number, number][]> = {
  // [frecuencia, inicio (s), duración (s)]
  correct: [
    [784, 0, 0.25],
    [1175, 0.09, 0.35],
  ],
  wrong: [
    [330, 0, 0.3],
    [262, 0.12, 0.4],
  ],
  achievement: [
    [659, 0, 0.3],
    [880, 0.1, 0.3],
    [1319, 0.2, 0.5],
  ],
  end: [
    [523, 0, 0.35],
    [392, 0.15, 0.5],
  ],
};

type Ctx = {
  currentTime: number;
  destination: unknown;
  createOscillator: () => {
    type: string;
    frequency: { value: number };
    connect: (n: unknown) => { connect: (n: unknown) => void };
    start: (t: number) => void;
    stop: (t: number) => void;
  };
  createGain: () => {
    gain: {
      setValueAtTime: (v: number, t: number) => void;
      exponentialRampToValueAtTime: (v: number, t: number) => void;
    };
  };
};
type CtxClass = new () => Ctx;
const web = globalThis as unknown as {
  AudioContext?: CtxClass;
  webkitAudioContext?: CtxClass;
};

let ctx: Ctx | null = null;

export function onSound() {
  return () => {};
}

export function playSound(kind: Cue) {
  try {
    const AudioCtx = web.AudioContext ?? web.webkitAudioContext;
    if (!AudioCtx) {
      return;
    }
    ctx = ctx ?? new AudioCtx();
    const now = ctx.currentTime;
    for (const [freq, start, dur] of NOTES[kind]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.12, now + start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.05);
    }
  } catch {
    // El navegador no permite sonido (por ejemplo, antes de tocar la página)
  }
}
