/**
 * Dispara o aceite da mesma entrega por todos os motoristas ao mesmo tempo.
 * Uso: npm run stress:accept -- [url]
 */
const baseUrl = process.argv[2] ?? 'http://localhost:3333';
const logins = ['ana', 'bruno', 'carla', 'diego', 'elisa', 'fabio', 'gabi', 'hugo', 'iris', 'joao'];

async function call(path: string, options: { token?: string; body?: unknown; method?: string } = {}) {
  const res = await fetch(baseUrl + path, {
    method: options.method ?? 'GET',
    headers: {
      'content-type': 'application/json',
      'x-no-latency': '1',
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  return { status: res.status, body: (await res.json()) as any };
}

const sessions = await Promise.all(
  logins.map((login) =>
    call('/auth/login', { method: 'POST', body: { email: `${login}@rotacerta.dev`, password: 'senha123' } }),
  ),
);
const tokens = sessions.map((session) => session.body.accessToken as string);

const available = await call('/deliveries?status=available&perPage=1', { token: tokens[0] });
const delivery = available.body.data[0];
console.log(`Entrega ${delivery.code} (id ${delivery.id}) disputada por ${tokens.length} motoristas`);

const results = await Promise.all(
  tokens.map((token) => call(`/deliveries/${delivery.id}/accept`, { method: 'POST', token })),
);
results.forEach((result, i) => {
  console.log(`  ${logins[i].padEnd(6)} -> ${result.status} ${result.body.error?.code ?? 'aceita'}`);
});
console.log(`Aceites confirmados: ${results.filter((result) => result.status === 200).length}`);
