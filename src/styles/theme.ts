import { Dimensions } from 'react-native';

/**
 * Paleta oficial de la app. Cualquier color nuevo debe salir de aquí.
 */
export const colors = {
  navy: '#191265',
  cream: '#EFEFD7',
  lavender: '#9996B9',
  green: '#4BAD75',
  wine: '#872B2B',
  white: '#FFFFFF',
  black: '#000000',

  // Variantes derivadas (transparencias de la paleta)
  navyMuted: 'rgba(25, 18, 101, 0.62)',
  // Fondo suave de filas y casillas: se ve tanto en tarjetas claras como oscuras
  navySoft: 'rgba(110, 106, 170, 0.14)',
  lavenderSoft: 'rgba(153, 150, 185, 0.35)',
  whiteMuted: 'rgba(255, 255, 255, 0.72)',
  whiteSoft: 'rgba(255, 255, 255, 0.14)',
  overlay: 'rgba(25, 18, 101, 0.6)',
} as const;

/** Degradado de dificultad (de Súper Fácil a Súper Difícil). */
export const difficultyColors = [
  '#4BAD75',
  '#A0AD4B',
  '#AD8B4B',
  '#9E5E30',
  '#A7553F',
  '#872B2B',
] as const;

/** Colores de los rangos de racha (de Novato a Leyenda). */
export const rankColors = {
  novato: '#6B6896',
  bronce: '#9E5E30',
  plata: '#7E8AA3',
  oro: '#AD8B4B',
  oroClaro: '#D9BE7C',
  diamante: '#4BAD75',
  leyenda: '#872B2B',
} as const;

/**
 * Geologica se incluye como fuentes estáticas: en Android el nombre de la
 * familia debe coincidir con el nombre del archivo y no se debe combinar con
 * fontWeight, por eso hay una familia por peso.
 */
export const fonts = {
  regular: 'Geologica-Regular',
  medium: 'Geologica-Medium',
  semibold: 'Geologica-SemiBold',
  bold: 'Geologica-Bold',
} as const;

const { width, height } = Dimensions.get('window');
const BASE_WIDTH = 412;
const BASE_HEIGHT = 917;
/** Alto de referencia cuando la pantalla está en horizontal (tablet o web). */
const BASE_LANDSCAPE_HEIGHT = 680;

const shortSide = Math.min(width, height);
const longSide = Math.max(width, height);

/**
 * Factor de escala según el tamaño de la pantalla, acotado para tablets.
 * Usa el lado corto y el largo para que no cambie al girar el dispositivo;
 * en horizontal (web en computador) también se limita por el alto.
 */
const factor = Math.min(
  Math.max(
    Math.min(
      shortSide / BASE_WIDTH,
      longSide / BASE_HEIGHT,
      width > height ? height / BASE_LANDSCAPE_HEIGHT : Infinity,
    ),
    0.78,
  ),
  1.6,
);

/** true si la ventana es ancha (tablet en horizontal o navegador). */
export const isWideLayout = (w: number, h: number) => w > h && w >= 700;

/** Escala un tamaño de diseño (pensado para 412×917) a la pantalla actual. */
export const scale = (size: number) => Math.round(size * factor);

export const shadow = {
  shadowColor: colors.black,
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.18,
  shadowRadius: 5,
  elevation: 4,
} as const;
