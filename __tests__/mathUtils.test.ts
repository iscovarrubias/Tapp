import {
  RAMAS,
  generateExercise,
  generateTrigExercise,
  getCalculusDerivative,
  normalizeMonomial,
  parseNumber,
  prettifyPower,
  formatNumber,
} from '../src/utils/mathUtils';

const REPEAT = 300;

describe('parseNumber', () => {
  it('acepta números válidos', () => {
    expect(parseNumber('12')).toBe(12);
    expect(parseNumber('-3.5')).toBe(-3.5);
    expect(parseNumber('0.')).toBe(0);
  });
  it('rechaza entradas incompletas o inválidas', () => {
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('-')).toBeNull();
    expect(parseNumber('1.2.3')).toBeNull();
    expect(parseNumber('3x')).toBeNull();
  });
});

describe('ejercicios', () => {
  it.each(RAMAS)('%s: la respuesta mostrada siempre es correcta', rama => {
    for (let i = 0; i < REPEAT; i++) {
      const ex = generateExercise([rama]);
      expect(ex.rama).toBe(rama);
      // La respuesta mostrada usa superíndices; se convierte al formato del teclado
      const typed = ex.answerText.replace(
        /[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,
        m =>
          '^' +
          m
            .split('')
            .map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))
            .join(''),
      );
      expect(ex.check(typed)).toBe(true);
      expect(ex.check('')).toBe(false);
    }
  });

  it('aritmética no acepta respuestas cercanas pero incorrectas', () => {
    for (let i = 0; i < REPEAT; i++) {
      const ex = generateExercise(['Aritmética']);
      const answer = Number(ex.answerText);
      expect(ex.check(String(answer + 1))).toBe(false);
      expect(ex.check(String(answer - 1))).toBe(false);
    }
  });

  it('trigonometría solo usa resultados finitos y acepta 2 decimales', () => {
    for (let i = 0; i < REPEAT; i++) {
      const ex = generateTrigExercise();
      const answer = Number(ex.answerText);
      expect(Number.isFinite(answer)).toBe(true);
      expect(Math.abs(answer)).toBeLessThan(2);
      expect(ex.check(answer.toFixed(2))).toBe(true);
    }
  });
});

describe('cálculo', () => {
  it('deriva monomios', () => {
    expect(getCalculusDerivative({ coef: 5, exp: 0 })).toBe('0');
    expect(getCalculusDerivative({ coef: 4, exp: 1 })).toBe('4');
    expect(getCalculusDerivative({ coef: 3, exp: 2 })).toBe('6x');
    expect(getCalculusDerivative({ coef: 4, exp: 3 })).toBe('12x^2');
  });
  it('normaliza formas equivalentes', () => {
    expect(normalizeMonomial('6x^1')).toBe('6x');
    expect(normalizeMonomial('1x^2')).toBe('x^2');
    expect(normalizeMonomial('7x^0')).toBe('7');
  });
  it('solo el coeficiente ya no basta', () => {
    for (let i = 0; i < REPEAT; i++) {
      const ex = generateExercise(['Cálculo']);
      if (ex.answerText.includes('x')) {
        expect(ex.check(ex.answerText.split('x')[0])).toBe(false);
      }
    }
  });
});

describe('formato', () => {
  it('formatea números y potencias', () => {
    expect(formatNumber(0.70710678)).toBe('0.71');
    expect(formatNumber(-0.0000001)).toBe('0');
    expect(prettifyPower('12x^2')).toBe('12x²');
    expect(prettifyPower('3x^')).toBe('3x^');
  });
});
