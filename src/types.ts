export type RootStackParamList = {
  Menu: undefined;
  'Aritmética': { timeLimit?: number };
  Álgebra: { timeLimit?: number };
  Geometría: { timeLimit?: number };
  Trigonometría: { timeLimit?: number };
  Cálculo: { timeLimit?: number };
  Mixto: { ramas: string[]; timeLimit: number };
  Difficulty: { ramas: string[] }; 
};
