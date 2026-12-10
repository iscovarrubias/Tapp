/**
 * Dirección del servidor en la versión web.
 *
 * Normalmente la web la sirve el mismo servidor del juego, así que se usa la
 * misma dirección de la página. Si se publica en otro sitio, se puede fijar
 * al compilar con la variable TAPP_SERVER_URL (ver web/build.mjs).
 */
declare const __TAPP_SERVER_URL__: string;

const page = (globalThis as { location?: { origin: string } }).location;

export const SERVER_URL = __TAPP_SERVER_URL__ || page?.origin || '';
