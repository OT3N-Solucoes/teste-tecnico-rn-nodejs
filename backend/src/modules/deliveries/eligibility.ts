import { setTimeout as sleep } from 'node:timers/promises';

/** Consulta o serviço externo de cadastro (CNH, seguro, bloqueios). Aqui, simulado. */
export async function isDriverEligible(_driverId: number): Promise<boolean> {
  await sleep(150 + Math.random() * 150);
  return true;
}
