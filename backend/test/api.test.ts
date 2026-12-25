import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';

process.env.DATABASE_PATH = ':memory:';
process.env.LATENCY_MAX_MS = '0';

const { createApp } = await import('../src/app.js');
const { seed } = await import('../src/seed.js');

let server: ReturnType<ReturnType<typeof createApp>['listen']>;
let baseUrl: string;

before(async () => {
  seed({ available: 30, history: 50 });
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
});

after(() => server.close());

async function call(path: string, options: { token?: string; body?: unknown; method?: string } = {}) {
  const res = await fetch(baseUrl + path, {
    method: options.method ?? 'GET',
    headers: {
      'content-type': 'application/json',
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  return { status: res.status, body: (await res.json()) as any };
}

async function loginAs(name: string) {
  const res = await call('/auth/login', {
    method: 'POST',
    body: { email: `${name}@rotacerta.dev`, password: 'senha123' },
  });
  return res.body.accessToken as string;
}

test('recusa acesso sem token', async () => {
  assert.equal((await call('/deliveries')).status, 401);
});

test('lista entregas disponíveis com paginação', async () => {
  const token = await loginAs('ana');
  const res = await call('/deliveries?status=available&perPage=10', { token });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.length, 10);
  assert.equal(res.body.meta.total, 30);
});

test('aceita uma entrega disponível e inicia a rota', async () => {
  const token = await loginAs('ana');
  const list = await call('/deliveries?status=available', { token });
  const id = list.body.data[0].id;

  const accepted = await call(`/deliveries/${id}/accept`, { method: 'POST', token });
  assert.equal(accepted.body.status, 'accepted');

  const started = await call(`/deliveries/${id}/start`, { method: 'POST', token });
  assert.equal(started.body.status, 'in_transit');
});
