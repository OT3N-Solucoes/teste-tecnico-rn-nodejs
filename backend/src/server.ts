import { createApp } from './app.js';
import { config } from './config.js';
import { db } from './db.js';

const { total } = db.prepare('SELECT COUNT(*) AS total FROM drivers').get() as { total: number };
if (total === 0) console.warn('Banco vazio. Rode `npm run seed` antes de usar a API.');

createApp().listen(config.port, '0.0.0.0', () => {
  console.log(`API em http://localhost:${config.port}`);
});
