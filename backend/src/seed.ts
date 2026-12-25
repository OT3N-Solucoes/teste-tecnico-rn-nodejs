import { db, migrate } from './db.js';
import { hashPassword } from './modules/auth/password.js';

const DRIVERS = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabi', 'Hugo', 'Íris', 'João'];
const FIRST = ['Marina', 'Paulo', 'Renata', 'Sérgio', 'Tatiana', 'Vitor', 'Lúcia', 'Otávio', 'Beatriz', 'Caio'];
const LAST = ['Souza', 'Lima', 'Ferreira', 'Alves', 'Rocha', 'Barbosa', 'Pinto', "Sant'Ana", 'Moraes', 'Duarte'];
const DISTRICTS = ['Asa Norte', 'Asa Sul', 'Lago Norte', 'Sudoeste', 'Águas Claras', 'Guará', 'Taguatinga', 'Noroeste'];
const PRODUCTS = ['Caixa pequena', 'Caixa média', 'Envelope', 'Eletrônico', 'Medicamento', 'Livro', 'Roupa'];

const DAY = 86_400_000;
const PASSWORD = 'senha123';

/** Gerador determinístico: o mesmo seed produz sempre os mesmos dados. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Horário de Brasília (UTC-3) de N dias atrás, em UTC. */
function brt(daysAgo: number, hour: number, minute = 0) {
  const today = new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10);
  return new Date(Date.parse(`${today}T00:00:00.000-03:00`) - daysAgo * DAY + (hour * 60 + minute) * 60_000);
}

export function seed({ available = 1200, history = 12_000 } = {}) {
  const random = createRandom(42);
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];

  db.exec(`
    DROP TABLE IF EXISTS delivery_events;
    DROP TABLE IF EXISTS delivery_items;
    DROP TABLE IF EXISTS deliveries;
    DROP TABLE IF EXISTS customers;
    DROP TABLE IF EXISTS refresh_tokens;
    DROP TABLE IF EXISTS drivers;
  `);
  migrate();

  const insertDriver = db.prepare('INSERT INTO drivers (name, email, password_hash) VALUES (?, ?, ?)');
  const insertCustomer = db.prepare('INSERT INTO customers (name, phone, address, district) VALUES (?, ?, ?, ?)');
  const insertDelivery = db.prepare(
    `INSERT INTO deliveries (code, customer_id, driver_id, status, fee_cents, scheduled_for, accepted_at, delivered_at, recipient_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertItem = db.prepare('INSERT INTO delivery_items (delivery_id, description, quantity) VALUES (?, ?, ?)');
  const insertEvent = db.prepare(
    'INSERT INTO delivery_events (delivery_id, driver_id, type, created_at) VALUES (?, ?, ?, ?)',
  );

  let sequence = 0;
  const customersCount = 800;

  function addDelivery(input: {
    status: 'available' | 'accepted' | 'in_transit' | 'delivered';
    driverId?: number;
    feeCents: number;
    scheduledFor: Date;
    deliveredAt?: Date;
  }) {
    sequence += 1;
    const { status, driverId = null, feeCents, scheduledFor, deliveredAt } = input;
    const acceptedAt = driverId ? new Date(scheduledFor.getTime() - 2 * 3_600_000).toISOString() : null;
    const id = Number(
      insertDelivery.run(
        `RC-${String(sequence).padStart(6, '0')}`,
        1 + Math.floor(random() * customersCount),
        driverId,
        status,
        feeCents,
        scheduledFor.toISOString(),
        acceptedAt,
        deliveredAt?.toISOString() ?? null,
        deliveredAt ? pick(FIRST) : null,
      ).lastInsertRowid,
    );

    const items = 1 + Math.floor(random() * 4);
    for (let i = 0; i < items; i++) insertItem.run(id, pick(PRODUCTS), 1 + Math.floor(random() * 3));

    insertEvent.run(id, null, 'created', new Date(scheduledFor.getTime() - DAY).toISOString());
    if (acceptedAt) insertEvent.run(id, driverId, 'accepted', acceptedAt);
    if (status === 'in_transit' || status === 'delivered') {
      insertEvent.run(id, driverId, 'in_transit', new Date(scheduledFor.getTime() - 3_600_000).toISOString());
    }
    if (deliveredAt) insertEvent.run(id, driverId, 'delivered', deliveredAt.toISOString());
  }

  db.exec('BEGIN');

  const passwordHash = hashPassword(PASSWORD);
  for (const name of DRIVERS) {
    const login = name.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase();
    insertDriver.run(name, `${login}@rotacerta.dev`, passwordHash);
  }

  for (let i = 0; i < customersCount; i++) {
    const district = pick(DISTRICTS);
    insertCustomer.run(
      `${pick(FIRST)} ${pick(LAST)}`,
      `(61) 9${String(Math.floor(random() * 1e8)).padStart(8, '0')}`,
      `${district}, Quadra ${1 + Math.floor(random() * 400)}, Casa ${1 + Math.floor(random() * 60)}`,
      district,
    );
  }

  // Histórico antigo (mais de 30 dias).
  for (let i = 0; i < history; i++) {
    const scheduledFor = brt(30 + Math.floor(random() * 300), 8 + Math.floor(random() * 10));
    addDelivery({
      status: 'delivered',
      driverId: 1 + (i % DRIVERS.length),
      feeCents: 800 + Math.floor(random() * 3000),
      scheduledFor,
      deliveredAt: new Date(scheduledFor.getTime() + Math.floor(random() * 3_600_000)),
    });
  }

  // Última semana: três entregas por dia para cada motorista (manhã, tarde e noite).
  for (let driverId = 1; driverId <= DRIVERS.length; driverId++) {
    for (let daysAgo = 7; daysAgo >= 1; daysAgo--) {
      const shifts = [
        { hour: 10, feeCents: 1000 },
        { hour: 15, feeCents: 1500 },
        { hour: 22, feeCents: 2000 + daysAgo * 100 },
      ];
      for (const { hour, feeCents } of shifts) {
        addDelivery({
          status: 'delivered',
          driverId,
          feeCents,
          scheduledFor: brt(daysAgo, hour),
          deliveredAt: brt(daysAgo, hour, 30),
        });
      }
    }
  }

  // Em andamento: uma aceita e uma em rota para cada motorista.
  const now = Date.now();
  for (let driverId = 1; driverId <= DRIVERS.length; driverId++) {
    addDelivery({ status: 'accepted', driverId, feeCents: 1800, scheduledFor: new Date(now + 60 * 60_000) });
    addDelivery({ status: 'in_transit', driverId, feeCents: 2200, scheduledFor: new Date(now + 30 * 60_000) });
  }

  for (let i = 0; i < available; i++) {
    addDelivery({
      status: 'available',
      feeCents: 800 + Math.floor(random() * 3000),
      scheduledFor: brt(-1 - Math.floor(random() * 5), 8 + Math.floor(random() * 10)),
    });
  }

  db.exec('COMMIT');
  return { deliveries: sequence, drivers: DRIVERS.length, customers: customersCount };
}
