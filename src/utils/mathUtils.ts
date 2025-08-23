export const operations = ['+', '-', '×', '÷'] as const;

export type ArithmeticExercise = {
  a: number;
  b: number;
  op: typeof operations[number];
};

export type AlgebraExercise = {
  x?: number;
  a: number;
  b: number;
  op: '+' | '-';
};

export type GeometryExercise = 
  | { type: 'cuadrado'; lado: number }
  | { type: 'rectangulo'; ancho: number; alto: number }
  | { type: 'circulo'; radio: number };

export type TrigExercise = {
  angle: number; 
  func: 'sin' | 'cos' | 'tan';
};

export type CalculusExercise = {
  coef: number;
  exp: number;
};

export function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateArithmeticExercise(): ArithmeticExercise {
  const op = operations[getRandomInt(0, operations.length - 1)];
  let a = getRandomInt(1, 20);
  let b = getRandomInt(1, 20);
  if (op === '÷') {
    b = getRandomInt(1, 10);
    a = b * getRandomInt(1, 10);
  }
  return { a, b, op };
}

export function getArithmeticResult({ a, b, op }: ArithmeticExercise): number {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '×': return a * b;
    case '÷': return a / b;
    default: return 0;
  }
}

export function generateAlgebraExercise(): AlgebraExercise {
  const a = getRandomInt(1, 20);
  const x = getRandomInt(1, 20);
  return { x, a, b: x + a, op: '+' };
}

export function getAlgebraResult({ a, b, op }: AlgebraExercise): number {
  switch (op) {
    case '+': return b - a;
    case '-': return b + a;
    default: return 0;
  }
}

export function generateGeometryExercise(): GeometryExercise {
  const types = ['cuadrado', 'rectangulo', 'circulo'] as const;
  const t = types[getRandomInt(0, types.length - 1)];

  switch (t) {
    case 'cuadrado': return { type: 'cuadrado', lado: getRandomInt(1, 10) };
    case 'rectangulo': return { type: 'rectangulo', ancho: getRandomInt(1, 10), alto: getRandomInt(1, 10) };
    case 'circulo': return { type: 'circulo', radio: getRandomInt(1, 10) };
  }
}

export function getGeometryResult(ex: GeometryExercise): number {
  switch (ex.type) {
    case 'cuadrado': return ex.lado ** 2;
    case 'rectangulo': return ex.ancho * ex.alto;
    case 'circulo': return Math.PI * ex.radio ** 2;
  }
}

export function generateTrigExercise(): TrigExercise {
  const funcs = ['sin', 'cos', 'tan'] as const;
  return {
    func: funcs[getRandomInt(0, funcs.length - 1)],
    angle: getRandomInt(0, 360),
  };
}

export function getTrigResult({ angle, func }: TrigExercise): number {
  const rad = (angle * Math.PI) / 180;
  switch (func) {
    case 'sin': return Math.sin(rad);
    case 'cos': return Math.cos(rad);
    case 'tan': return Math.tan(rad);
    default: return 0;
  }
}

export function generateCalculusExercise(): CalculusExercise {
  return { coef: getRandomInt(1, 10), exp: getRandomInt(1, 5) };
}

export function getCalculusDerivative({ coef, exp }: CalculusExercise): string {
  if (exp === 0) return '0';
  const newCoef = coef * exp;
  const newExp = exp - 1;
  return newExp === 0 ? `${newCoef}` : `${newCoef}x^${newExp}`;
}

export function isValidNumberInput(text: string): boolean {
  return /^-?\d*\.?\d*$/.test(text);
}
