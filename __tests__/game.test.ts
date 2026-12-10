import { applyKey, BACKSPACE } from '../src/utils/keyboardInput';
import { createGame, gameReducer, GameState } from '../src/utils/gameReducer';
import type { Exercise } from '../src/utils/mathUtils';

describe('teclado', () => {
  const type = (keys: string[], mode: 'numeric' | 'algebra' = 'numeric') =>
    keys.reduce((value, key) => applyKey(value, key, mode), '');

  it('el signo es un interruptor', () => {
    expect(type(['-', '-', '3'])).toBe('3');
    expect(type(['3', '-'])).toBe('-3');
  });
  it('solo un punto decimal', () => {
    expect(type(['2', '.', '.', '5'])).toBe('2.5');
    expect(type(['.', '5'])).toBe('0.5');
  });
  it('sin ceros a la izquierda', () => {
    expect(type(['0', '5'])).toBe('5');
  });
  it('borra', () => {
    expect(type(['1', '2', BACKSPACE])).toBe('1');
  });
  it('modo algebraico', () => {
    expect(type(['1', '2', 'x', '^', '2'], 'algebra')).toBe('12x^2');
    expect(type(['^', 'x', 'x', '^', '^'], 'algebra')).toBe('x^');
    expect(type(['3', 'x', '4'], 'algebra')).toBe('3x');
    expect(type(['.'], 'algebra')).toBe('');
  });
});

const fixed = (answer: string): Exercise => ({
  rama: 'Aritmética',
  caption: '',
  prompt: '',
  answerText: answer,
  keyboard: 'numeric',
  check: input => input === answer,
  explanation: '',
});

const run = (
  state: GameState,
  ...actions: Parameters<typeof gameReducer>[1][]
) => actions.reduce(gameReducer, state);

describe('juego', () => {
  it('un acierto suma solo un punto aunque se siga tecleando', () => {
    const s = run(
      createGame(fixed('12'), 10),
      { type: 'key', key: '1' },
      { type: 'key', key: '2' },
      { type: 'key', key: '3' },
      { type: 'submit' },
    );
    expect(s.score).toBe(1);
    expect(s.phase).toBe('feedback');
  });

  it('tres errores terminan la partida tras mostrar el último', () => {
    let s = createGame(fixed('5'), 10);
    for (let i = 0; i < 3; i++) {
      s = run(s, { type: 'key', key: '1' }, { type: 'submit' });
      s = gameReducer(s, { type: 'next', exercise: fixed('5') });
    }
    expect(s.errors).toBe(3);
    expect(s.phase).toBe('over');
    expect(s.loseReason).toBe('errors');
  });

  it('saltar cuenta como error y se acaba el tiempo', () => {
    let s = run(createGame(fixed('5'), 2), { type: 'skip' });
    expect(s.errors).toBe(1);
    s = run(
      s,
      { type: 'next', exercise: fixed('5') },
      { type: 'tick' },
      { type: 'tick' },
    );
    expect(s.feedback).toBe('timeout');
    s = gameReducer(s, { type: 'next', exercise: fixed('5') });
    expect(s.phase).toBe('over');
    expect(s.loseReason).toBe('time');
  });

  it('verificar sin respuesta solo avisa', () => {
    const s = run(createGame(fixed('5'), 10), { type: 'submit' });
    expect(s.errors).toBe(0);
    expect(s.notice).toBeTruthy();
  });

  it('reiniciar conserva el mejor puntaje', () => {
    let s = run(createGame(fixed('5'), 10), { type: 'key', key: '5' });
    s = gameReducer(s, { type: 'restart', exercise: fixed('5') });
    expect(s.score).toBe(0);
    expect(s.best).toBe(1);
    expect(s.previousBest).toBe(1);
  });
});
