import { finalizeNames } from '../src/screens/PlayersScreen';
import { rankResults } from '../src/screens/ResultsScreen';
import { createGame, gameReducer } from '../src/utils/gameReducer';
import { generateExercise } from '../src/utils/mathUtils';

describe('multijugador', () => {
  it('rellena nombres vacíos y evita repetidos', () => {
    expect(finalizeNames(['Ana', '', 'ana', ' Beto '])).toEqual([
      'Ana',
      'Jugador 2',
      'ana 2',
      'Beto',
    ]);
  });

  it('ordena resultados y detecta empates', () => {
    const { sorted, winners } = rankResults([
      { name: 'Ana', score: 3 },
      { name: 'Beto', score: 7 },
      { name: 'Caro', score: 7 },
    ]);
    expect(sorted.map(r => r.name)).toEqual(['Beto', 'Caro', 'Ana']);
    expect(winners.map(r => r.name)).toEqual(['Beto', 'Caro']);
  });

  it('el reloj no corre hasta que el jugador empieza', () => {
    let s = createGame(generateExercise(['Aritmética']), 10, 0, true);
    s = gameReducer(s, { type: 'tick' });
    s = gameReducer(s, { type: 'key', key: '1' });
    expect(s.timeLeft).toBe(10);
    expect(s.input).toBe('');
    s = gameReducer(s, { type: 'start' });
    s = gameReducer(s, { type: 'tick' });
    expect(s.phase).toBe('playing');
    expect(s.timeLeft).toBe(9);
  });
});

describe('online', () => {
  it('la misma semilla produce los mismos ejercicios', () => {
    const { createSeededRandom } = require('../src/utils/mathUtils');
    const a = createSeededRandom(1234);
    const b = createSeededRandom(1234);
    const ramas = ['Aritmética', 'Geometría', 'Cálculo'] as const;
    for (let i = 0; i < 50; i++) {
      expect(generateExercise(ramas, a).prompt).toBe(
        generateExercise(ramas, b).prompt,
      );
    }
  });
});

describe('modo Wi-Fi local', () => {
  it('completa la dirección del servidor', () => {
    const { normalizeServerAddress } = require('../src/online/api');
    expect(normalizeServerAddress('192.168.1.20')).toBe(
      'http://192.168.1.20:3000',
    );
    expect(normalizeServerAddress(' 192.168.1.20:4000/ ')).toBe(
      'http://192.168.1.20:4000',
    );
    expect(normalizeServerAddress('https://tapp.onrender.com')).toBe(
      'https://tapp.onrender.com',
    );
  });
});
