import { createApp } from './app.js';
import { randomBytes } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { createDatabase } from './db.js';

const PORT = Number(process.env.PORT) || 3000;
let secret = process.env.JWT_SECRET;
if (!secret || secret.length < 16) {
  // Sin clave configurada se usa una temporal: sirve para jugar en la red
  // local, pero las sesiones se cierran cada vez que se reinicia el servidor.
  secret = randomBytes(32).toString('hex');
  console.warn(
    'Aviso: no hay JWT_SECRET (mira .env.example). Se usa una clave temporal.',
  );
}

const db = await createDatabase();
console.log(
  process.env.DATABASE_URL
    ? 'Base de datos: PostgreSQL'
    : 'Base de datos: archivo SQLite',
);
const allowGuests = process.env.ALLOW_GUESTS !== 'false';
const { httpServer } = createApp({ db, secret, allowGuests });

/** Direcciones IPv4 de esta PC en la red local (para el modo Wi-Fi local). */
function localAddresses() {
  return Object.values(networkInterfaces())
    .flat()
    .filter(net => net && net.family === 'IPv4' && !net.internal)
    .map(net => net.address);
}

httpServer.listen(PORT, () => {
  console.log(`Servidor listo en el puerto ${PORT}`);
  if (allowGuests) {
    const ips = localAddresses();
    if (ips.length > 0) {
      console.log(
        'Modo Wi-Fi local: en la app escribe una de estas direcciones',
      );
      for (const ip of ips) {
        console.log(`  ${ip}:${PORT}`);
      }
    }
  }
});
