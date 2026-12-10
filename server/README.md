# Servidor del modo online

Servidor Node.js con Express y Socket.io. Maneja:

- Cuentas con usuario y contraseña (contraseñas cifradas con scrypt, sesiones con JWT de 90 días).
- Salas con código de 4 letras (hasta 6 jugadores).
- Partidas en vivo: todos reciben la misma semilla, así que les tocan los mismos ejercicios.
- Estadísticas por usuario (partidas, victorias, mejor puntaje) y ranking.
- Progreso de cada cuenta (racha, monedas, temas, Plus, estadísticas y logros) para usar la misma cuenta en varios dispositivos.
- Desafío diario con ranking semanal y lista de amigos.

Base de datos:

- **Sin configurar nada:** SQLite en un archivo (`node:sqlite`, incluido en Node 22.13 o superior). Ideal para tu PC y el modo Wi-Fi local.
- **Con `DATABASE_URL`:** PostgreSQL (por ejemplo Neon, gratis). Es lo que hay que usar en el servidor público para que las cuentas no se pierdan.

## Probarlo en tu PC

```sh
cd server
npm install
copy .env.example .env     # en Windows (en Mac/Linux: cp .env.example .env)
# edita .env y pon una JWT_SECRET larga
npm start
```

El servidor queda en `http://localhost:3000`.

- **Emulador de Android:** la app ya apunta a `http://10.0.2.2:3000`.
- **Teléfono real en tu Wi-Fi:** en `src/online/config.ts` cambia `DEV_SERVER_URL` por la IP
  de tu PC, por ejemplo `http://192.168.1.20:3000` (la ves con `ipconfig`). Si Windows pregunta,
  permite a Node en el firewall para redes privadas.

Pruebas del servidor: `npm test`. Para probar también PostgreSQL: `TEST_DATABASE_URL=postgresql://... npm test`.

## Modo Wi-Fi local (sin internet)

1. En una PC conectada al mismo Wi-Fi que los teléfonos: `cd server`, `npm install` (solo la
   primera vez) y `npm start`. No hace falta crear `.env`.
2. La consola muestra la dirección para la app, por ejemplo:

   ```
   Modo Wi-Fi local: en la app escribe una de estas direcciones
     192.168.1.20:3000
   ```

3. En cada teléfono: Multijugador, Wi-Fi local, escribe esa dirección y tu nombre, y toca Conectar.
   Uno crea la sala y los demás se unen con el código.
4. Si Windows pregunta, permite a Node en el firewall para **redes privadas**.

En este modo se entra solo con un nombre (sin cuenta) y no se guardan estadísticas.

**Desde el navegador:** si compilaste la versión web (`npm run web:build` en la carpeta de la
app), tablets, iPads y computadores de la red pueden jugar abriendo `http://192.168.1.20:3000`
(la misma dirección que muestra la consola). La dirección del servidor ya viene puesta.

## Publicarlo en Render con base de datos en Neon

1. En [neon.com](https://neon.com) crea un proyecto gratis (región más cercana, por ejemplo São Paulo).
   Copia la "connection string" (empieza con `postgresql://` y termina con `?sslmode=require`).
2. Sube el proyecto a GitHub (repositorio privado).
3. En [render.com](https://render.com) crea un **Web Service** desde el repositorio, con:
   - Root Directory: (vacío, la raíz del proyecto)
   - Build Command: `npm ci && npm run web:build && npm ci --prefix server`
   - Start Command: `npm start --prefix server`
   - Variables de entorno:
     - `DATABASE_URL`: la connection string de Neon
     - `JWT_SECRET`: una cadena larga y aleatoria (si la cambias, todos tienen que volver a entrar)
     - `ALLOW_GUESTS=false` (en el servidor público hace falta cuenta)
4. Copia la dirección que te da Render (por ejemplo `https://pirfect.onrender.com`) en
   `PROD_SERVER_URL` de `src/online/config.ts` y vuelve a compilar la app.
   La versión web y la política de privacidad quedan en esa misma dirección.

Las tablas se crean solas la primera vez. En el plan gratuito de Render el servidor se duerme
tras 15 minutos sin uso y la primera conexión tarda cerca de un minuto; los datos no se pierden
porque están en Neon. Para que no se duerma, el plan pagado más barato de Render basta.

## Protocolo

REST: `GET /api/estado`, `POST /api/registro`, `POST /api/login`, `POST /api/invitado` (modo local), `GET /api/yo` (con `Authorization: Bearer`), `GET /api/ranking`.

Con sesión (`Authorization: Bearer`):

- `GET /api/progreso` y `PUT /api/progreso` (`{ progreso, updated }`): guarda el progreso; gana la versión más nueva.
- `GET /api/desafio?dia=AAAA-MM-DD`: ranking de la semana (lunes a domingo) y `miPuntaje` del día. Funciona sin sesión, pero entonces no trae `miPuntaje`.
- `POST /api/desafio` (`{ dia, puntaje }`): guarda el puntaje del desafío. Solo cuenta el primer intento de cada día.
- `GET /api/amigos?dia=`, `POST /api/amigos` (`{ usuario }`) y `DELETE /api/amigos/:usuario`: lista de amigos con su racha y puntos del desafío de la semana (máximo 100).

Socket.io (con `auth: { token }`): `sala:crear`, `sala:unirse`, `sala:salir`, `sala:empezar`,
`partida:puntaje`. El servidor emite `sala:estado`, `partida:inicio` y `partida:fin`.
Al crear o unirse a una sala la app manda su racha (`racha: { dias, mejor }`); cada jugador de
la sala y de los resultados trae `racha` (días) para mostrar su rango.
