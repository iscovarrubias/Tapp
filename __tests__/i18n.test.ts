import { setLanguage, tr } from '../src/i18n';

describe('traducción automática', () => {
  afterAll(() => setLanguage('es'));

  it('en español deja el texto igual', () => {
    setLanguage('es');
    expect(tr('Elige la dificultad')).toBe('Elige la dificultad');
  });

  it('traduce frases fijas y con partes variables', () => {
    setLanguage('en');
    expect(tr('Elige la dificultad')).toBe('Choose the difficulty');
    expect(tr('Incorrecto, era 42')).toBe('Wrong, it was 42');
    expect(tr('Rango Plata, racha de 4 días')).toBe(
      'Rank Silver, streak of 4 days',
    );
    expect(tr('Puntaje: ')).toBe('Score: ');
    expect(tr(', Medio (20 s)')).toBe(', Medium (20 s)');
    // Nombres y números quedan igual
    expect(tr('Ana')).toBe('Ana');
    expect(tr('12 × 4 =')).toBe('12 × 4 =');
  });
});
