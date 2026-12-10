import type { KeyboardMode } from './mathUtils';

export const BACKSPACE = '←';
export const MAX_INPUT_LENGTH = 10;

export const KEY_ROWS: Record<KeyboardMode, string[][]> = {
  numeric: [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['.', '0', '-'],
    [BACKSPACE],
  ],
  algebra: [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['x', '0', '^'],
    ['-', BACKSPACE],
  ],
};

/**
 * Aplica una tecla al texto actual y devuelve el nuevo texto.
 * Evita entradas imposibles como "--3", "2..5", "05" o "x^^".
 */
export function applyKey(
  value: string,
  key: string,
  mode: KeyboardMode,
): string {
  if (key === BACKSPACE) {
    return value.slice(0, -1);
  }

  // El signo funciona como interruptor: pone o quita el "-" del inicio
  if (key === '-') {
    return value.startsWith('-') ? value.slice(1) : `-${value}`;
  }

  if (value.length >= MAX_INPUT_LENGTH) {
    return value;
  }

  const body = value.replace(/^-/, '');
  const sign = value.startsWith('-') ? '-' : '';

  if (key === '.') {
    if (mode !== 'numeric' || body.includes('.')) {
      return value;
    }
    return body === '' ? `${sign}0.` : value + '.';
  }

  if (key === 'x') {
    if (mode !== 'algebra' || body.includes('x')) {
      return value;
    }
    return value + 'x';
  }

  if (key === '^') {
    if (mode !== 'algebra' || !body.endsWith('x') || body.includes('^')) {
      return value;
    }
    return value + '^';
  }

  if (/^\d$/.test(key)) {
    // Nada de ceros a la izquierda: "0" + "5" → "5"
    if (body === '0') {
      return sign + key;
    }
    // Después de la x solo puede ir el exponente
    if (body.endsWith('x')) {
      return value;
    }
    return value + key;
  }

  return value;
}
