/**
 * Voz para el modo accesible.
 *
 * - speak(): lee un texto. Con lector de pantalla (TalkBack / VoiceOver) usa
 *   sus anuncios; en la web usa la voz del navegador.
 * - listen(): responde con la voz (micrófono). Hoy funciona en la versión web
 *   (Chrome, Edge, Safari). En la app del teléfono, quien usa lector de
 *   pantalla puede dictar con el teclado del sistema; para micrófono propio
 *   ver docs/GUIA.md (paquete @react-native-voice/voice).
 */
import { AccessibilityInfo, Platform } from 'react-native';
import { getLanguage } from '../i18n';

type WebWindow = {
  speechSynthesis?: {
    cancel: () => void;
    speak: (u: unknown) => void;
  };
  SpeechSynthesisUtterance?: new (text: string) => { lang: string };
  SpeechRecognition?: new () => WebRecognition;
  webkitSpeechRecognition?: new () => WebRecognition;
};

type WebRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: (e: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>;
  }) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
};

const web = (Platform.OS === 'web' ? globalThis : {}) as WebWindow;
const langTag = () => (getLanguage() === 'es' ? 'es-ES' : 'en-US');

export const canSpeak =
  Platform.OS !== 'web' ||
  (!!web.speechSynthesis && !!web.SpeechSynthesisUtterance);

export function speak(text: string) {
  if (Platform.OS === 'web') {
    if (web.speechSynthesis && web.SpeechSynthesisUtterance) {
      web.speechSynthesis.cancel();
      const utterance = new web.SpeechSynthesisUtterance(text);
      utterance.lang = langTag();
      web.speechSynthesis.speak(utterance);
    }
    return;
  }
  AccessibilityInfo.announceForAccessibility(text);
}

const Recognition = web.SpeechRecognition ?? web.webkitSpeechRecognition;
export const canListen = Platform.OS === 'web' && !!Recognition;

/** Escucha una respuesta y devuelve lo que se dijo (o null). */
export function listen(): Promise<string | null> {
  if (!Recognition) {
    return Promise.resolve(null);
  }
  return new Promise(resolve => {
    const rec = new Recognition();
    let heard: string | null = null;
    rec.lang = langTag();
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = e => {
      heard = e.results[0]?.[0]?.transcript ?? null;
    };
    rec.onerror = () => resolve(null);
    rec.onend = () => resolve(heard);
    rec.start();
  });
}

const WORDS_ES: Record<string, string> = {
  '×': ' por ',
  '÷': ' dividido entre ',
  '−': ' menos ',
  '-': ' menos ',
  '+': ' más ',
  '=': ' igual a ',
  '²': ' al cuadrado',
  '^': ' elevado a ',
  π: ' pi ',
  '°': ' grados',
  '(': ' ',
  ')': ' ',
};
const WORDS_EN: Record<string, string> = {
  '×': ' times ',
  '÷': ' divided by ',
  '−': ' minus ',
  '-': ' minus ',
  '+': ' plus ',
  '=': ' equals ',
  '²': ' squared',
  '^': ' to the power of ',
  π: ' pi ',
  '°': ' degrees',
  '(': ' ',
  ')': ' ',
};
const SUPERSCRIPTS: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
};

/** Convierte un ejercicio ("12 × 4 =") en texto para leer en voz alta. */
export function spokenMath(text: string): string {
  const es = getLanguage() === 'es';
  const words = es ? WORDS_ES : WORDS_EN;
  let out = text
    .replace(/sen\(/g, es ? 'seno de (' : 'sine of (')
    .replace(/cos\(/g, es ? 'coseno de (' : 'cosine of (')
    .replace(/tan\(/g, es ? 'tangente de (' : 'tangent of (')
    .replace(/f\(x\)/g, es ? 'efe de equis' : 'f of x')
    // Exponentes en superíndice (x³): "elevado a 3", salvo ² que se lee aparte
    .replace(
      /([⁰¹³⁴⁵⁶⁷⁸⁹]+)/g,
      m =>
        (es ? ' elevado a ' : ' to the power of ') +
        m
          .split('')
          .map(c => SUPERSCRIPTS[c])
          .join(''),
    )
    .replace(/(\d)x/g, '$1 x')
    .replace(/\bx\b/g, es ? ' equis ' : ' x ');
  for (const [symbol, word] of Object.entries(words)) {
    out = out.split(symbol).join(word);
  }
  return out.replace(/\s+/g, ' ').trim();
}

const NUMBER_WORDS: Record<string, string> = {
  cero: '0',
  uno: '1',
  una: '1',
  dos: '2',
  tres: '3',
  cuatro: '4',
  cinco: '5',
  seis: '6',
  siete: '7',
  ocho: '8',
  nueve: '9',
  diez: '10',
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
};

/** Convierte lo que se dijo ("menos 12", "3,5") en una respuesta. */
export function parseSpokenAnswer(heard: string): string {
  let t = heard.toLowerCase().trim();
  for (const [word, digit] of Object.entries(NUMBER_WORDS)) {
    t = t.replace(new RegExp(`\\b${word}\\b`, 'g'), digit);
  }
  t = t
    .replace(/\b(menos|minus|negativo|negative)\s*/g, '-')
    .replace(/\b(coma|punto|point)\b/g, '.')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/\s*equis|\s*x\b/g, 'x')
    .replace(/\b(elevado a|al|to the power of)\s*/g, '^')
    .replace(/\s+/g, '');
  return t.replace(/[^0-9x^.-]/g, '').slice(0, 10);
}
