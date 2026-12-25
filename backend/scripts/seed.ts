import { seed } from '../src/seed.js';

const result = seed();
console.log(`Seed concluído: ${result.deliveries} entregas, ${result.drivers} motoristas, ${result.customers} clientes.`);
