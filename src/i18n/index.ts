/**
 * Idiomas. La app detecta el idioma del dispositivo: si es español se usa
 * tal cual; en cualquier otro idioma se muestra en inglés.
 *
 * La traducción es automática para todo el texto que pasa por el componente
 * <Text> de la app (src/components/Text.tsx): busca la frase en el
 * diccionario (en.ts), incluidas frases con números o nombres, como
 * "Faltan 3 días". Para otros textos (por ejemplo etiquetas de accesibilidad)
 * se usa tr('…').
 */
import { en } from './en';

export type Language = 'es' | 'en';

function detectLanguage(): Language {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale ?? 'es';
    return locale.toLowerCase().startsWith('es') ? 'es' : 'en';
  } catch {
    return 'es';
  }
}

let language: Language = detectLanguage();

export const getLanguage = () => language;
/** Locale para fechas (es / en). */
export const getLocale = () => (language === 'es' ? 'es' : 'en');
/** Solo para pruebas. */
export const setLanguage = (lang: Language) => {
  language = lang;
};

type Pattern = { regex: RegExp; keys: string[]; template: string };

const escape = (s: string) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');

// Frases con partes variables ({n}, {name}…) se convierten en expresiones
const patterns: Pattern[] = Object.entries(en)
  .filter(([key]) => /\{\w+\}/.test(key))
  .map(([key, template]) => {
    const keys: string[] = [];
    const source = key
      .split(/(\{\w+\})/)
      .map(part => {
        const m = part.match(/^\{(\w+)\}$/);
        if (m) {
          keys.push(m[1]);
          return '(.+?)';
        }
        return escape(part);
      })
      .join('');
    return { regex: new RegExp(`^${source}$`, 's'), keys, template };
  })
  // Las más específicas (más texto fijo) primero
  .sort((a, b) => b.regex.source.length - a.regex.source.length);

function translateCore(text: string): string | null {
  const exact = en[text];
  if (exact !== undefined) {
    return exact;
  }
  for (const p of patterns) {
    const m = text.match(p.regex);
    if (m) {
      return p.keys.reduce(
        (out, key, i) => out.split(`{${key}}`).join(tr(m[i + 1])),
        p.template,
      );
    }
  }
  return null;
}

/** Traduce un texto en español al idioma del dispositivo. */
export function tr<T extends string | undefined>(text: T): T;
export function tr(text: string | undefined): string | undefined {
  if (language === 'es' || !text || !/[a-záéíóúñ]/i.test(text)) {
    return text;
  }
  // Conserva los espacios del principio y del final
  const lead = text.match(/^\s*/)![0];
  const trail = text.match(/\s*$/)![0];
  const core = text.trim().replace(/\s+/g, ' ');
  const translated = translateCore(core);
  return translated === null ? text : lead + translated + trail;
}
