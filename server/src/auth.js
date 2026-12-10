import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

export const USERNAME_RULE = /^[A-Za-z0-9_ñÑáéíóúÁÉÍÓÚ]{3,16}$/;
export const MIN_PASSWORD = 6;

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  const [salt, hex] = stored.split(':');
  const expected = Buffer.from(hex, 'hex');
  const hash = await scryptAsync(password, salt, KEY_LENGTH);
  return expected.length === hash.length && timingSafeEqual(expected, hash);
}

export function signToken(userId, secret) {
  return jwt.sign({ sub: String(userId) }, secret, { expiresIn: '90d' });
}

/** Sesión de invitado (modo Wi-Fi local): no se guarda en la base de datos. */
export function signGuestToken(guestId, name, secret) {
  return jwt.sign({ sub: `g${guestId}`, name }, secret, { expiresIn: '1d' });
}

/** Devuelve el id del usuario, o null si el token no es válido o es de invitado. */
export function readToken(token, secret) {
  const payload = readPayload(token, secret);
  if (!payload || payload.sub.startsWith('g')) {
    return null;
  }
  return Number(payload.sub);
}

/** Devuelve { id, usuario } del invitado, o null. Los ids de invitado son negativos. */
export function readGuestToken(token, secret) {
  const payload = readPayload(token, secret);
  if (!payload || !payload.sub.startsWith('g')) {
    return null;
  }
  return {
    id: -Number(payload.sub.slice(1)),
    usuario: payload.name,
    invitado: true,
  };
}

function readPayload(token, secret) {
  try {
    const payload = jwt.verify(token, secret);
    return typeof payload.sub === 'string' ? payload : null;
  } catch {
    return null;
  }
}

export const GUEST_NAME_RULE = /^[\p{L}\p{N}_ ]{1,14}$/u;

/** Valida usuario y contraseña; devuelve un mensaje de error o null. */
export function validateCredentials(usuario, clave) {
  if (typeof usuario !== 'string' || !USERNAME_RULE.test(usuario)) {
    return 'El usuario debe tener de 3 a 16 letras, números o guion bajo';
  }
  if (typeof clave !== 'string' || clave.length < MIN_PASSWORD) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres`;
  }
  return null;
}
