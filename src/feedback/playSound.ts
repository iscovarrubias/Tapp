/**
 * Teléfono: los sonidos los reproduce <SoundHost /> (montado en App.tsx).
 */
export type Cue = 'correct' | 'wrong' | 'achievement' | 'end';

type Listener = (kind: Cue) => void;
const listeners = new Set<Listener>();

export function onSound(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function playSound(kind: Cue) {
  listeners.forEach(listener => listener(kind));
}
