/**
 * Generadores y validadores de ejercicios para cada rama.
 *
 * Cada ejercicio sabe mostrarse (caption + prompt), sabe cuál es su respuesta
 * en texto y sabe validar lo que escribe el jugador. Así la pantalla de juego
 * no necesita conocer los detalles de ninguna rama.
 */

export const RAMAS = [
  'Aritmética',
  'Álgebra',
  'Geometría',
  'Trigonometría',
  'Cálculo',
] as const;

export type Rama = (typeof RAMAS)[number];

/** numeric: dígitos, punto y signo. algebra: además "x" y "^". */
export type KeyboardMode = 'numeric' | 'algebra';

export type Exercise = {
  rama: Rama;
  /** Línea pequeña sobre el ejercicio (instrucción o fórmula general). */
  caption: string;
  /** El ejercicio en sí. */
  prompt: string;
  /** Respuesta correcta lista para mostrar. */
  answerText: string;
  keyboard: KeyboardMode;
  check: (input: string) => boolean;
  /** Cómo se resuelve, paso a paso (se muestra al fallar). */
  explanation: string;
};

// ========== UTILIDADES ==========

/** Generador de números aleatorios en [0, 1). */
export type Random = () => number;

let random: Random = Math.random;

export function getRandomInt(min: number, max: number): number {
  return Math.floor(random() * (max - min + 1)) + min;
}

/**
 * Generador con semilla (mulberry32): con la misma semilla produce siempre
 * la misma secuencia. Así todos los jugadores online reciben los mismos
 * ejercicios.
 */
/* eslint-disable no-bitwise */
export function createSeededRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* eslint-enable no-bitwise */

function pick<T>(items: readonly T[]): T {
  return items[getRandomInt(0, items.length - 1)];
}

/** Convierte la entrada del teclado en número, o null si no es válida. */
export function parseNumber(input: string): number | null {
  const text = input.trim();
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(text)) {
    return null;
  }
  return Number(text);
}

/** Formatea un número con hasta `decimals` decimales, sin ceros sobrantes. */
export function formatNumber(value: number, decimals = 2): string {
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  // Evita mostrar "-0"
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

const SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

/** "12x^2" → "12x²" (deja un "^" final tal cual mientras se escribe). */
export function prettifyPower(text: string): string {
  return text.replace(/\^(\d+)/g, (_, digits: string) =>
    digits
      .split('')
      .map(d => SUPERSCRIPTS[d])
      .join(''),
  );
}

const exact = (answer: number) => (input: string) => {
  const value = parseNumber(input);
  return value !== null && Math.abs(value - answer) < 1e-9;
};

const approx = (answers: number[], tolerance: number) => (input: string) => {
  const value = parseNumber(input);
  return (
    value !== null &&
    answers.some(answer => Math.abs(value - answer) <= tolerance + 1e-9)
  );
};

// ========== ARITMÉTICA ==========

export const operations = ['+', '-', '×', '÷'] as const;
export type Operation = (typeof operations)[number];

export function getArithmeticResult(a: number, b: number, op: Operation) {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      return a / b;
  }
}

export function generateArithmeticExercise(): Exercise {
  const op = pick(operations);
  let a = getRandomInt(1, 20);
  let b = getRandomInt(1, 20);
  if (op === '÷') {
    // Divisiones siempre exactas
    b = getRandomInt(1, 10);
    a = b * getRandomInt(1, 10);
  }
  const answer = getArithmeticResult(a, b, op);
  const symbol = op === '-' ? '−' : op;
  const r = formatNumber(answer);
  const explanation = {
    '+': `Suma ${a} y ${b}: da ${r}`,
    '-': `A ${a} réstale ${b}: da ${r}`,
    '×': `${a} veces ${b} es ${r}`,
    '÷': `${r}, porque ${r} × ${b} = ${a}`,
  }[op];

  return {
    rama: 'Aritmética',
    caption: 'Calcula',
    prompt: `${a} ${symbol} ${b} =`,
    answerText: r,
    keyboard: 'numeric',
    check: exact(answer),
    explanation,
  };
}

// ========== ÁLGEBRA ==========

export function generateAlgebraExercise(): Exercise {
  const form = pick(['suma', 'resta', 'producto'] as const);
  let prompt: string;
  let x: number;
  let explanation: string;

  switch (form) {
    case 'suma': {
      x = getRandomInt(1, 20);
      const a = getRandomInt(1, 20);
      prompt = `x + ${a} = ${x + a}`;
      explanation = `Pasa el ${a} restando: x = ${x + a} − ${a} = ${x}`;
      break;
    }
    case 'resta': {
      const a = getRandomInt(1, 20);
      x = getRandomInt(a, a + 20);
      prompt = `x − ${a} = ${x - a}`;
      explanation = `Pasa el ${a} sumando: x = ${x - a} + ${a} = ${x}`;
      break;
    }
    case 'producto': {
      const a = getRandomInt(2, 9);
      x = getRandomInt(1, 12);
      prompt = `${a}x = ${a * x}`;
      explanation = `Divide ambos lados por ${a}: x = ${a * x} ÷ ${a} = ${x}`;
      break;
    }
  }

  return {
    rama: 'Álgebra',
    caption: 'Encuentra el valor de x',
    prompt,
    answerText: String(x),
    keyboard: 'numeric',
    check: exact(x),
    explanation,
  };
}

// ========== GEOMETRÍA ==========

function geometry(
  caption: string,
  prompt: string,
  answer: number,
  explanation: string,
): Exercise {
  return {
    rama: 'Geometría',
    caption,
    prompt,
    answerText: formatNumber(answer),
    keyboard: 'numeric',
    check: exact(answer),
    explanation,
  };
}

export function generateGeometryExercise(): Exercise {
  const type = pick([
    'cuadrado',
    'rectangulo',
    'circulo',
    'triangulo',
    'perimetro-cuadrado',
    'perimetro-rectangulo',
  ] as const);

  switch (type) {
    case 'cuadrado': {
      const lado = getRandomInt(2, 10);
      return geometry(
        'Área = lado × lado',
        `A = ${lado} × ${lado}`,
        lado * lado,
        `Multiplica el lado por sí mismo: ${lado} × ${lado} = ${lado * lado}`,
      );
    }
    case 'rectangulo': {
      const ancho = getRandomInt(3, 8);
      const alto = getRandomInt(3, 8);
      return geometry(
        'Área = ancho × alto',
        `A = ${ancho} × ${alto}`,
        ancho * alto,
        `Multiplica ancho por alto: ${ancho} × ${alto} = ${ancho * alto}`,
      );
    }
    case 'triangulo': {
      const base = getRandomInt(3, 8);
      const altura = getRandomInt(3, 8);
      return geometry(
        'Área = (base × altura) ÷ 2',
        `A = (${base} × ${altura}) ÷ 2`,
        (base * altura) / 2,
        `${base} × ${altura} = ${base * altura}, y la mitad es ${formatNumber(
          (base * altura) / 2,
        )}`,
      );
    }
    case 'perimetro-cuadrado': {
      const lado = getRandomInt(2, 8);
      return geometry(
        'Perímetro = 4 × lado',
        `P = 4 × ${lado}`,
        4 * lado,
        `Suma los 4 lados iguales: 4 × ${lado} = ${4 * lado}`,
      );
    }
    case 'perimetro-rectangulo': {
      const ancho = getRandomInt(2, 6);
      const alto = getRandomInt(2, 6);
      return geometry(
        'Perímetro = 2 × (ancho + alto)',
        `P = 2 × (${ancho} + ${alto})`,
        2 * (ancho + alto),
        `${ancho} + ${alto} = ${ancho + alto}, y el doble es ${
          2 * (ancho + alto)
        }`,
      );
    }
    case 'circulo': {
      const radio = getRandomInt(2, 6);
      const conPi314 = 3.14 * radio * radio;
      const conPiReal = Math.PI * radio * radio;
      return {
        rama: 'Geometría',
        caption: 'Área = π × radio²  (π ≈ 3.14)',
        prompt: `A = π × ${radio}²`,
        answerText: formatNumber(conPi314),
        keyboard: 'numeric',
        // Se acepta el resultado con π ≈ 3.14 o con π real (2 decimales)
        check: approx([conPi314, conPiReal], 0.01),
        explanation: `${radio}² = ${radio * radio}, y 3.14 × ${
          radio * radio
        } = ${formatNumber(conPi314)}`,
      };
    }
  }
}

// ========== TRIGONOMETRÍA ==========

/** Ángulos notables: se pueden resolver de memoria. */
export const NOTABLE_ANGLES = [
  0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360,
] as const;

export type TrigFunction = 'sen' | 'cos' | 'tan';

export function getTrigResult(func: TrigFunction, angle: number): number {
  const rad = (angle * Math.PI) / 180;
  switch (func) {
    case 'sen':
      return Math.sin(rad);
    case 'cos':
      return Math.cos(rad);
    case 'tan':
      return Math.tan(rad);
  }
}

/** Valor exacto de un ángulo notable: 0.87 → "√3/2". */
export function exactTrigValue(value: number): string {
  const forms: [number, string][] = [
    [0, '0'],
    [0.5, '1/2'],
    [Math.SQRT2 / 2, '√2/2'],
    [Math.sqrt(3) / 2, '√3/2'],
    [1, '1'],
    [Math.sqrt(3) / 3, '√3/3'],
    [Math.sqrt(3), '√3'],
  ];
  const found = forms.find(([v]) => Math.abs(Math.abs(value) - v) < 1e-9);
  if (!found) {
    return formatNumber(value);
  }
  return value < -1e-9 ? `−${found[1]}` : found[1];
}

export function generateTrigExercise(): Exercise {
  const func = pick(['sen', 'cos', 'tan'] as const);
  // La tangente no está definida en 90° ni en 270°
  const angles =
    func === 'tan'
      ? NOTABLE_ANGLES.filter(angle => angle % 180 !== 90)
      : NOTABLE_ANGLES;
  const angle = pick(angles);
  const answer = getTrigResult(func, angle);

  return {
    rama: 'Trigonometría',
    caption: 'Responde con 2 decimales',
    prompt: `${func}(${angle}°) =`,
    answerText: formatNumber(answer),
    keyboard: 'numeric',
    check: approx([answer], 0.01),
    explanation: trigExplanation(func, angle, answer),
  };
}

function trigExplanation(func: TrigFunction, angle: number, value: number) {
  const exactText = exactTrigValue(value);
  const decimal = formatNumber(value);
  return exactText === decimal || /^−?\d+$/.test(exactText)
    ? `Es un ángulo notable: ${func}(${angle}°) = ${decimal}`
    : `Es un ángulo notable: ${func}(${angle}°) = ${exactText}, que es ${decimal}`;
}

// ========== CÁLCULO ==========

export type Monomial = { coef: number; exp: number };

/** Derivada de c × xⁿ en formato de teclado: "12x^2", "6x", "4" o "0". */
export function getCalculusDerivative({ coef, exp }: Monomial): string {
  if (exp === 0) {
    return '0';
  }
  const newCoef = coef * exp;
  const newExp = exp - 1;
  if (newExp === 0) {
    return String(newCoef);
  }
  const coefText = newCoef === 1 ? '' : String(newCoef);
  return newExp === 1 ? `${coefText}x` : `${coefText}x^${newExp}`;
}

/** Normaliza variantes equivalentes: "6x^1" → "6x", "1x^2" → "x^2", "3x^0" → "3". */
export function normalizeMonomial(input: string): string {
  let text = input.toLowerCase().replace(/[\s*]/g, '');
  text = text.replace(/x\^1$/, 'x');
  text = text.replace(/^(-?)1x/, '$1x');
  if (/x\^0$/.test(text)) {
    text = text.replace(/x\^0$/, '');
    if (text === '' || text === '-') {
      text += '1';
    }
  }
  return text;
}

export function formatMonomial({ coef, exp }: Monomial): string {
  if (exp === 0) {
    return String(coef);
  }
  const coefText = coef === 1 ? '' : String(coef);
  return exp === 1 ? `${coefText}x` : `${coefText}x^${exp}`;
}

export function generateCalculusExercise(): Exercise {
  const monomial = { coef: getRandomInt(1, 6), exp: getRandomInt(0, 4) };
  const answer = getCalculusDerivative(monomial);

  return {
    rama: 'Cálculo',
    caption: 'Deriva la función',
    prompt: `f(x) = ${prettifyPower(formatMonomial(monomial))}`,
    answerText: prettifyPower(answer),
    keyboard: 'algebra',
    check: input => normalizeMonomial(input) === answer,
    explanation: calculusExplanation(monomial, answer),
  };
}

function calculusExplanation({ coef, exp }: Monomial, answer: string) {
  if (exp === 0) {
    return 'La derivada de un número solo es 0';
  }
  if (exp === 1) {
    return `La derivada de ${coef === 1 ? '' : coef}x es ${coef}`;
  }
  return `${coef} × ${exp} = ${exp * coef} y el exponente baja a ${
    exp - 1
  }: ${prettifyPower(answer)}`;
}

// ========== SELECCIÓN ==========

const generators: Record<Rama, () => Exercise> = {
  Aritmética: generateArithmeticExercise,
  Álgebra: generateAlgebraExercise,
  Geometría: generateGeometryExercise,
  Trigonometría: generateTrigExercise,
  Cálculo: generateCalculusExercise,
};

/**
 * Genera un ejercicio de una de las ramas elegidas, al azar.
 * `rng` permite usar un generador con semilla (modo online).
 */
export function generateExercise(
  ramas: readonly Rama[],
  rng: Random = Math.random,
): Exercise {
  const previous = random;
  random = rng;
  try {
    const rama = ramas.length > 0 ? pick(ramas) : 'Aritmética';
    return generators[rama]();
  } finally {
    random = previous;
  }
}
