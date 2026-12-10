# Guía de Πrfect para seguir sola

Esta guía resume cómo está hecha la app, cómo probarla, cómo publicarla y qué falta. Todo lo que dice "en la carpeta del proyecto" se refiere a `E:\Proyectos\Proyecto Juego\TApp`.

## 1. Lo primero después de copiar los cambios

En una terminal, dentro de la carpeta del proyecto:

```sh
npm install
npm test            # deben pasar todas las pruebas
cd server
npm install
npm test
```

Para compilar Android hace falta Java 21 (el de Android Studio es Java 25 y Gradle no lo acepta). En PowerShell, antes de compilar:

```powershell
$env:JAVA_HOME = 'C:\Users\ISA\.jdks\jbr-21.0.11'
cd android
.\gradlew generateCodegenArtifactsFromSchema
.\gradlew assembleDebug
```

`generateCodegenArtifactsFromSchema` evita el error de CMake "add_subdirectory given source ... async-storage ... not an existing directory". Basta correrlo una vez después de cada `npm install`.

Google Play exige que las apps nuevas apunten a Android 16: en `android\build.gradle` deja `compileSdkVersion = 36`, `targetSdkVersion = 36` y `buildToolsVersion = "36.0.0"`.

El APK queda en `android\app\build\outputs\apk\debug\app-debug.apk`.

## 2. Cómo está organizada

| Carpeta o archivo | Qué hay |
| --- | --- |
| `App.tsx` | Navegación entre pantallas |
| `src/screens/` | Cada pantalla (inicio, menú, juego, desafío, progreso, amigos, ajustes, tienda, multijugador, sala…) |
| `src/components/` | Piezas reutilizables (tarjeta, botón, teclado, moneda, insignia de rango…) |
| `src/styles/theme.ts` | Colores, fuentes y escala. Cualquier color nuevo va aquí |
| `src/styles/themes.ts` | Temas de la tienda (fondo y tarjeta) y sus precios |
| `src/utils/mathUtils.ts` | Generadores de ejercicios por rama |
| `src/utils/gameReducer.ts` | Reglas de la partida (tiempo, errores, puntaje, racha de aciertos) |
| `src/utils/streak.ts` | Racha diaria, rangos, protectores y recuperar racha |
| `src/utils/achievements.ts` | Estadísticas por rama, logros y semilla del desafío diario |
| `src/i18n/` | Idiomas: `en.ts` tiene la traducción al inglés (la clave es el texto en español) |
| `src/accessibility/speech.ts` | Voz y micrófono del modo accesible |
| `src/feedback/` | Sonidos suaves y vibración (los sonidos están en `assets/sounds`) |
| `src/onboarding/` | Tutorial de la primera vez |
| `src/utils/economy.ts` | Monedas, precios, Plus y cada cuánto sale un anuncio |
| `src/stats/StatsContext.tsx` | Guarda racha, monedas y compras en el teléfono |
| `src/monetization/` | Anuncios y compras (ahora en modo prueba) |
| `src/online/` | Conexión con el servidor (cuentas, salas, Wi-Fi local) |
| `server/` | Servidor Node + Socket.io (cuentas, salas, ranking) y la web |
| `web/` | Versión web (se compila con `npm run web:build`) |
| `docs/` | Esta guía y los textos de Play Store |

### Cambios rápidos que puedes hacer tú

- **Precios y recompensas:** `src/utils/economy.ts` (arriba del todo están `PRICES`, `REWARDED_AD_COINS`, `INTERSTITIAL_EVERY`…).
- **Rangos y días de cada uno:** `RANKS` en `src/utils/streak.ts`.
- **Temas nuevos:** agrega uno a `THEMES` en `src/styles/themes.ts` (fondo oscuro y tarjeta clara para que se lea bien).
- **Precio de Plus que se muestra:** `PLUS_PRICE_LABEL` en `src/monetization/purchases.ts`.
- **Tiempo de cada dificultad:** `LEVELS` en `src/screens/DifficultyScreen.tsx`.

- **Logros nuevos:** agrega uno a `ACHIEVEMENTS` en `src/utils/achievements.ts` (texto corto en `mark`, sin íconos).
- **Textos nuevos en inglés:** agrega la frase en español y su traducción en `src/i18n/en.ts`. Si una frase tiene números, usa `{n}`, por ejemplo `'Faltan {n} días': '{n} days left'`.
- **Explicaciones de los ejercicios:** el campo `explanation` de cada generador en `src/utils/mathUtils.ts`.

Reglas de estilo: nunca usar el punto medio en textos y no usar emojis en el juego.

### Qué hace cada parte nueva

- **Desafío diario:** todos reciben los mismos ejercicios ese día (todas las ramas, 20 s). Solo cuenta el primer intento, también si sale a mitad. El ranking es de lunes a domingo y necesita cuenta.
- **Explicación al fallar:** debajo del error aparece "Así se resuelve"; con "Siguiente" se avanza antes.
- **Práctica sin reloj:** en la pantalla de dificultad, "Practicar sin reloj". No termina por errores, no da monedas y cuenta para la racha diaria si acierta al menos una.
- **Progreso:** se abre tocando la racha del inicio o "Progreso". Muestra rachas, mejores marcas, aciertos por rama y los 12 logros.
- **Amigos:** se agregan por nombre de usuario; se ve su racha y sus puntos del desafío de la semana.
- **Ajustes:** modo accesible, sonidos, vibración, cuenta, tutorial, política de privacidad y borrar la cuenta.
- **Sincronización:** con cuenta, el progreso (racha, monedas, temas, Plus, estadísticas) se guarda en el servidor y se junta al entrar desde otro dispositivo, sin perder lo mejor de cada uno.
- **Idiomas:** si el teléfono está en español se ve en español; en cualquier otro idioma, en inglés.
- **Modo accesible:** se activa solo con TalkBack o VoiceOver, o a mano en Ajustes. Triplica el tiempo (mínimo 30 s, salvo online y desafío), lee los ejercicios y permite responder con el micrófono (el micrófono funciona en la versión web; en el teléfono responde con el teclado del lector de pantalla).

## 3. Servidor y versión web

- Probar en tu PC: `cd server`, `npm run dev`. Queda en `http://localhost:3000`.
- Versión web: en la carpeta del proyecto `npm run web:build`. Desde ese momento el servidor también sirve la web en su misma dirección (en Wi-Fi local: `http://IP-DE-TU-PC:3000` desde cualquier tablet, iPad o computador).
- La política de privacidad queda en `http://TU-SERVIDOR/privacidad.html`.
- Detalles: `server/README.md`.

### Publicar el servidor

El servidor usa PostgreSQL si tiene la variable `DATABASE_URL` (por ejemplo una base gratis en Neon) y un archivo SQLite si no. En Render se usa Neon, así las cuentas no se pierden aunque el servidor se reinicie. Los pasos están en `server/README.md` y en el documento "Cómo lanzar Πrfect paso a paso".

Cuando tengas la dirección del servidor, ponla en `PROD_SERVER_URL` de `src/online/config.ts` y vuelve a compilar la app.

## 4. Publicar en Google Play

El paso a paso completo (llave, AAB, Play Console, prueba cerrada de 14 días, formularios) está en el documento "Cómo lanzar Πrfect paso a paso". Aquí queda el resumen técnico.

### 4.1 Crear tu llave de publicación (una sola vez)

Esta llave firma todas las versiones de la app. **Si la pierdes no podrás actualizarla**, guarda una copia y las contraseñas en un lugar seguro (no en el proyecto).

```powershell
cd C:\Users\ISA
& "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -v -storetype PKCS12 -keystore pirfect-upload.keystore -alias pirfect -keyalg RSA -keysize 2048 -validity 10000
```

Luego crea (o edita) el archivo `C:\Users\ISA\.gradle\gradle.properties` con:

```
PIRFECT_UPLOAD_STORE_FILE=C:/Users/ISA/pirfect-upload.keystore
PIRFECT_UPLOAD_KEY_ALIAS=pirfect
PIRFECT_UPLOAD_STORE_PASSWORD=la-contraseña-que-elegiste
PIRFECT_UPLOAD_KEY_PASSWORD=la-contraseña-que-elegiste
```

### 4.2 Generar la versión para la tienda

```powershell
$env:JAVA_HOME = 'C:\Users\ISA\.jdks\jbr-21.0.11'
cd android
.\gradlew bundleRelease     # AAB para subir a Play: android\app\build\outputs\bundle\release\app-release.aab
.\gradlew assembleRelease   # APK firmado para instalar y probar
```

Antes de cada actualización sube `versionCode` (1, 2, 3…) y `versionName` en `android/app/build.gradle`.

El identificador de la app es `com.pirfect.app`. Se puede cambiar solo **antes** de la primera subida a Play.

### 4.3 Play Console

1. Crea tu cuenta de desarrolladora en [play.google.com/console](https://play.google.com/console) (pago único de US$25).
2. Crear app: nombre, idioma español, tipo juego, gratis.
3. Llena la ficha con `docs/FICHA_PLAY_STORE.md` y las imágenes de `play-store/`.
4. Completa los cuestionarios (clasificación, público objetivo, seguridad de los datos).
5. Sube el AAB a **Pruebas internas** primero, pruébalo en tu teléfono y luego pásalo a Producción.
   Las cuentas personales nuevas deben hacer una prueba cerrada con 12 personas durante 14 días antes de publicar en Producción.

## 5. Anuncios y suscripción reales

Hoy funcionan en **modo prueba**: el anuncio es una pantalla de ejemplo y Plus se activa sin cobrar. El modo prueba solo existe al compilar en desarrollo; en la versión publicada no sale ningún anuncio de ejemplo y Plus aparece como "Disponible muy pronto" hasta que conectes los servicios reales. Todo el resto (frecuencia de anuncios, monedas, beneficios de Plus) ya está hecho; solo hay que conectar los servicios en dos archivos.

### Anuncios (Google AdMob)

1. Crea una cuenta en [admob.google.com](https://admob.google.com) y registra la app (Android y, si quieres, iOS).
2. Crea dos bloques de anuncios: **Intersticial** (entre partidas) y **Bonificado** (monedas por ver un anuncio).
3. Instala la librería: `npm install react-native-google-mobile-ads` y agrega tu ID de app de AdMob en `app.json` según su guía: [docs](https://docs.page/invertase/react-native-google-mobile-ads).
4. En `src/monetization/ads.ts` cambia `show()` para cargar y mostrar `InterstitialAd` o `RewardedAd` con tus IDs, y devolver `true` cuando el bonificado entrega la recompensa. Pon `ADS_TEST_MODE = false`.
5. Mientras pruebas usa los IDs de prueba de Google, nunca toques tus propios anuncios reales.

### Suscripción (Google Play y App Store)

1. En Play Console > Monetizar > Suscripciones crea una con el id `pirfect_plus_mensual` y el precio que quieras (por ejemplo US$1,99 al mes).
2. Instala `react-native-iap` y sigue su guía: [docs](https://hyochan.github.io/react-native-iap/).
3. En `src/monetization/purchases.ts` y en el botón "Activar Plus" de `src/screens/ShopScreen.tsx`, cambia `activatePlus` por la compra real, y al confirmar la compra activa Plus hasta la fecha de vencimiento que entrega la tienda. Pon `PURCHASES_TEST_MODE = false`.
4. Lo ideal es que el servidor verifique la compra con Google antes de activar Plus (para que nadie lo active con trampas).

## 6. Pendientes recomendados (en orden)

1. Publicar el servidor en Render con Neon y poner su dirección en la app (ver el documento de lanzamiento).
2. Conectar AdMob y la suscripción real (sección 5).
3. Recordatorio diario con notificación (por ejemplo a las 19:00 si aún no juegas): instalar `@notifee/react-native`, pedir el permiso de notificaciones de Android 13 o superior y programar el aviso cada día al abrir la app. Se puede agregar un interruptor en Ajustes junto a Sonidos y Vibración.
4. Que el servidor verifique las compras de Plus con Google, para que nadie lo active con trampas.
5. Compilar en una Mac para iOS (`cd ios && pod install`, `npx react-native-asset` para las fuentes) y publicar en App Store (cuenta de US$99 al año).
6. Probar la app con estudiantes y ajustar precios y dificultad.
