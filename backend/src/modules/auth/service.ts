import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../../config.js';
import { db } from '../../db.js';
import { HttpError } from '../../errors.js';
import { verifyPassword } from './password.js';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

function issueTokens(driverId: number) {
  const accessToken = jwt.sign({}, config.jwtSecret, {
    subject: String(driverId),
    expiresIn: config.accessTokenTtlSeconds,
  });
  const refreshToken = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + config.refreshTokenTtlDays * 86_400_000).toISOString();

  db.prepare('INSERT INTO refresh_tokens (driver_id, token_hash, expires_at) VALUES (?, ?, ?)').run(
    driverId,
    sha256(refreshToken),
    expiresAt,
  );
  return { accessToken, refreshToken };
}

export function login(email: string, password: string) {
  const driver = db.prepare('SELECT * FROM drivers WHERE email = ?').get(email) as
    | { id: number; name: string; email: string; password_hash: string }
    | undefined;

  if (!driver || !verifyPassword(password, driver.password_hash)) {
    throw new HttpError(401, 'invalid_credentials', 'E-mail ou senha inválidos');
  }
  return {
    ...issueTokens(driver.id),
    driver: { id: driver.id, name: driver.name, email: driver.email },
  };
}

/**
 * Refresh tokens são de uso único. Se um token já usado reaparece, tratamos como
 * vazamento e encerramos todas as sessões do motorista.
 */
export function refresh(refreshToken: string) {
  const stored = db
    .prepare('SELECT * FROM refresh_tokens WHERE token_hash = ?')
    .get(sha256(refreshToken)) as
    | { id: number; driver_id: number; expires_at: string; used_at: string | null }
    | undefined;

  if (!stored || stored.expires_at < new Date().toISOString()) {
    throw new HttpError(401, 'invalid_refresh_token', 'Sessão expirada');
  }
  if (stored.used_at) {
    db.prepare('DELETE FROM refresh_tokens WHERE driver_id = ?').run(stored.driver_id);
    throw new HttpError(401, 'refresh_token_reused', 'Sessão encerrada por segurança');
  }

  db.prepare('UPDATE refresh_tokens SET used_at = ? WHERE id = ?').run(
    new Date().toISOString(),
    stored.id,
  );
  return issueTokens(stored.driver_id);
}
