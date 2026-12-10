/**
 * Sonidos suaves y vibración al responder. Se pueden apagar en Ajustes.
 */
import { Platform, Vibration } from 'react-native';
import { playSound, type Cue } from './playSound';

export type { Cue };

let settings = { sound: true, vibration: true };

export function configureFeedback(next: {
  sound: boolean;
  vibration: boolean;
}) {
  settings = next;
}

// Vibraciones cortas y suaves (ms). En iOS solo existe una vibración fija,
// así que ahí se usa solo en los momentos importantes.
const PATTERNS: Record<Cue, number | number[]> = {
  correct: 15,
  wrong: [0, 35, 70, 35],
  achievement: [0, 25, 60, 25, 60, 25],
  end: 60,
};

export function cue(kind: Cue) {
  if (settings.sound) {
    playSound(kind);
  }
  if (settings.vibration && (Platform.OS !== 'ios' || kind !== 'correct')) {
    try {
      Vibration.vibrate(PATTERNS[kind]);
    } catch {
      // Sin vibración disponible
    }
  }
}
