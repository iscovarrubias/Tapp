/**
 * Dirección del servidor del modo online.
 *
 * - En desarrollo con el emulador de Android, 10.0.2.2 apunta a tu PC.
 * - En un teléfono real, cambia DEV_SERVER_URL por la IP de tu PC en la red
 *   Wi-Fi (por ejemplo http://192.168.1.20:3000).
 * - Cuando publiques el servidor (Render), pon su dirección en PROD_SERVER_URL.
 */
const DEV_SERVER_URL = 'http://10.0.2.2:3000';
const PROD_SERVER_URL = 'https://tu-servidor.onrender.com';

export const SERVER_URL = __DEV__ ? DEV_SERVER_URL : PROD_SERVER_URL;
