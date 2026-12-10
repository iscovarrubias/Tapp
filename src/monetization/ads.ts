/**
 * Anuncios. Por ahora funcionan en MODO PRUEBA: se muestra una pantalla de
 * ejemplo en vez de un anuncio real. Para usar anuncios reales se conecta
 * aquí Google AdMob (ver MONETIZACION.md); el resto de la app no cambia.
 *
 * Reglas para que no molesten:
 * - Nunca durante una partida, solo al salir de la pantalla de fin de juego.
 * - Como mucho uno cada 4 partidas y 3 minutos (ver economy.ts).
 * - Los anuncios con recompensa son siempre opcionales.
 * - Con Πrfect Plus no hay anuncios.
 */
import { Platform } from 'react-native';

export type AdKind = 'interstitial' | 'rewarded';
export type AdRequest = {
  kind: AdKind;
  /** true si el anuncio se vio completo (para dar la recompensa). */
  done: (completed: boolean) => void;
};

export const ADS_TEST_MODE = true;

let host: ((request: AdRequest) => void) | null = null;

export const ads = {
  /**
   * En la web no hay anuncios. Los de prueba solo salen en desarrollo: en una
   * versión publicada sin AdMob conectado no se muestra ningún anuncio.
   */
  available: Platform.OS !== 'web' && (!ADS_TEST_MODE || __DEV__),

  /** El componente <AdHost> se registra aquí para mostrar los anuncios. */
  setHost(listener: (request: AdRequest) => void) {
    host = listener;
    return () => {
      if (host === listener) {
        host = null;
      }
    };
  },

  show(kind: AdKind): Promise<boolean> {
    if (!ads.available || !host) {
      return Promise.resolve(false);
    }
    const current = host;
    return new Promise(resolve => current({ kind, done: resolve }));
  },
};
