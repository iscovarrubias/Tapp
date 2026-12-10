import { parseSpokenAnswer, spokenMath } from '../src/accessibility/speech';
import { setLanguage } from '../src/i18n';

describe('voz', () => {
  afterAll(() => setLanguage('es'));

  it('lee los ejercicios en palabras', () => {
    setLanguage('es');
    expect(spokenMath('12 × 4 =')).toBe('12 por 4 igual a');
    expect(spokenMath('x − 5 = 3')).toBe('equis menos 5 igual a 3');
    expect(spokenMath('f(x) = 4x³')).toBe(
      'efe de equis igual a 4 equis elevado a 3',
    );
    setLanguage('en');
    expect(spokenMath('8 ÷ 2 =')).toBe('8 divided by 2 equals');
  });

  it('entiende respuestas dichas', () => {
    expect(parseSpokenAnswer('menos 12')).toBe('-12');
    expect(parseSpokenAnswer('3,5')).toBe('3.5');
    expect(parseSpokenAnswer('cinco')).toBe('5');
    expect(parseSpokenAnswer('12 equis al 2')).toBe('12x^2');
  });
});
