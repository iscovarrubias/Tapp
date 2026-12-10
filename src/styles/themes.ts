/**
 * Temas de la tienda. Solo cambian el fondo y el color de las tarjetas; el
 * resto de la paleta (verde, lavanda, vino) se mantiene en todos.
 */
export type AppTheme = {
  id: string;
  name: string;
  background: string;
  card: string;
  /** Precio en monedas (0 = gratis). */
  price: number;
};

export const THEMES: readonly AppTheme[] = [
  {
    id: 'clasico',
    name: 'Clásico',
    background: '#191265',
    card: '#EFEFD7',
    price: 0,
  },
  {
    id: 'noche',
    name: 'Noche',
    background: '#0D0A33',
    card: '#E6E5F2',
    price: 300,
  },
  {
    id: 'bosque',
    name: 'Bosque',
    background: '#12392B',
    card: '#EDF2E4',
    price: 300,
  },
  {
    id: 'oceano',
    name: 'Océano',
    background: '#0F3350',
    card: '#E7F0F2',
    price: 300,
  },
  {
    id: 'vino',
    name: 'Vino',
    background: '#4A1620',
    card: '#F4E9E3',
    price: 300,
  },
  {
    id: 'grafito',
    name: 'Grafito',
    background: '#1D1C24',
    card: '#EFEEE8',
    price: 300,
  },
];

export const DEFAULT_THEME = THEMES[0];

export function themeById(id: string | null | undefined): AppTheme {
  return THEMES.find(t => t.id === id) ?? DEFAULT_THEME;
}
