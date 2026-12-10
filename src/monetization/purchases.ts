/**
 * Compras dentro de la app (Πrfect Plus). Por ahora en MODO PRUEBA: activar
 * Plus no cobra nada. Para cobrar de verdad se conecta aquí Google Play
 * Billing y App Store (ver MONETIZACION.md).
 */
import { Platform } from 'react-native';

export const PURCHASES_TEST_MODE = true;

/** Id del producto de suscripción (el mismo en Google Play y App Store). */
export const PLUS_PRODUCT_ID = 'pirfect_plus_mensual';

/** Precio que se muestra. Con la tienda real se lee de Google Play. */
export const PLUS_PRICE_LABEL = 'US$1,99 al mes';

/**
 * El modo prueba solo funciona en desarrollo: en una versión publicada, mientras
 * no esté conectada la compra real, Plus aparece como "disponible muy pronto".
 */
export const purchasesReady = !PURCHASES_TEST_MODE || __DEV__;

/** En la web la suscripción se compra desde la app del teléfono. */
export const canPurchase = Platform.OS !== 'web' && purchasesReady;

/** Días que dura cada mes de Plus. */
export const PLUS_DAYS = 30;
