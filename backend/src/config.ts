import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

const isProduction = process.env.NODE_ENV === 'production';

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret && isProduction) throw new Error('JWT_SECRET é obrigatório em produção');
  return secret || 'dev-only-secret';
}

export const config = {
  port: Number(process.env.PORT ?? 3333),
  databasePath: process.env.DATABASE_PATH ?? './data/rotacerta.db',
  jwtSecret: jwtSecret(),
  accessTokenTtlSeconds: Number(process.env.ACCESS_TOKEN_TTL_SECONDS ?? 60),
  refreshTokenTtlDays: 30,
  latency: {
    min: Number(process.env.LATENCY_MIN_MS ?? 200),
    max: Number(process.env.LATENCY_MAX_MS ?? 1200),
  },
};
