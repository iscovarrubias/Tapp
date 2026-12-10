/**
 * Temas de la tienda. Solo cambian el fondo y el color de las tarjetas; el
 * resto de la paleta (verde, lavanda, vino) se mantiene en todos.
 * Todos los fondos tienen contraste suficiente con el texto blanco, y todas
 * las tarjetas con el texto azul.
 */
export type ThemeGroup = 'Clásicos' | 'Pasteles' | 'Llamativos';

export type AppTheme = {
  id: string;
  name: string;
  group: ThemeGroup;
  background: string;
  card: string;
  /** Precio en monedas (0 = gratis). */
  price: number;
  /** true en modo oscuro: tarjetas oscuras con texto claro. */
  dark?: boolean;
};

export const THEME_GROUPS: readonly ThemeGroup[] = [
  'Clásicos',
  'Pasteles',
  'Llamativos',
];

export const THEMES: readonly AppTheme[] = [
  // Clásicos
  {
    id: 'clasico',
    name: 'Clásico',
    group: 'Clásicos',
    background: '#191265',
    card: '#EFEFD7',
    price: 0,
  },
  {
    id: 'noche',
    name: 'Noche',
    group: 'Clásicos',
    background: '#0D0A33',
    card: '#E6E5F2',
    price: 300,
  },
  {
    id: 'bosque',
    name: 'Bosque',
    group: 'Clásicos',
    background: '#12392B',
    card: '#EDF2E4',
    price: 300,
  },
  {
    id: 'oceano',
    name: 'Océano',
    group: 'Clásicos',
    background: '#0F3350',
    card: '#E7F0F2',
    price: 300,
  },
  {
    id: 'vino',
    name: 'Vino',
    group: 'Clásicos',
    background: '#4A1620',
    card: '#F4E9E3',
    price: 300,
  },
  {
    id: 'grafito',
    name: 'Grafito',
    group: 'Clásicos',
    background: '#1D1C24',
    card: '#EFEEE8',
    price: 300,
  },
  // Pasteles: tarjetas de colores suaves
  {
    id: 'lavanda',
    name: 'Lavanda',
    group: 'Pasteles',
    background: '#5A4A9C',
    card: '#EEE8FB',
    price: 300,
  },
  {
    id: 'menta',
    name: 'Menta',
    group: 'Pasteles',
    background: '#2C6E5F',
    card: '#E2F5EE',
    price: 300,
  },
  {
    id: 'durazno',
    name: 'Durazno',
    group: 'Pasteles',
    background: '#A2503F',
    card: '#FDEEE6',
    price: 300,
  },
  {
    id: 'cielo',
    name: 'Cielo',
    group: 'Pasteles',
    background: '#33628F',
    card: '#E3EFFA',
    price: 300,
  },
  {
    id: 'rosa',
    name: 'Rosa',
    group: 'Pasteles',
    background: '#97405F',
    card: '#FCE8EF',
    price: 300,
  },
  // Llamativos: fondos intensos
  {
    id: 'neon',
    name: 'Neón',
    group: 'Llamativos',
    background: '#5B21B6',
    card: '#F4EEFF',
    price: 400,
  },
  {
    id: 'coral',
    name: 'Coral',
    group: 'Llamativos',
    background: '#C2412D',
    card: '#FFF0EA',
    price: 400,
  },
  {
    id: 'turquesa',
    name: 'Turquesa',
    group: 'Llamativos',
    background: '#0E6F78',
    card: '#DFF8F6',
    price: 400,
  },
  {
    id: 'mango',
    name: 'Mango',
    group: 'Llamativos',
    background: '#B4410C',
    card: '#FFF3DF',
    price: 400,
  },
  {
    id: 'magenta',
    name: 'Magenta',
    group: 'Llamativos',
    background: '#9D1A8F',
    card: '#FDEBFA',
    price: 400,
  },
];

export const DEFAULT_THEME = THEMES[0];

export function themeById(id: string | null | undefined): AppTheme {
  return THEMES.find(t => t.id === id) ?? DEFAULT_THEME;
}

/** Colores del modo oscuro. */
export const DARK_CARD = '#242336';
export const darkText = {
  text: '#EFEFD7',
  muted: 'rgba(239, 239, 215, 0.68)',
  wine: '#F09A9A',
};

/** Oscurece un color hex mezclándolo con negro (amount de 0 a 1). */
function darken(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) =>
    Math.round(((n >> shift) & 255) * (1 - amount))
      .toString(16)
      .padStart(2, '0');
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}

/**
 * Modo oscuro sobre cualquier tema: el fondo del tema se oscurece y las
 * tarjetas pasan a gris azulado oscuro con texto claro.
 */
export function withDarkMode(theme: AppTheme, on: boolean): AppTheme {
  if (!on) {
    return theme;
  }
  return {
    ...theme,
    background: darken(theme.background, 0.55),
    card: DARK_CARD,
    dark: true,
  };
}
