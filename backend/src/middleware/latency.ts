import type { RequestHandler } from 'express';
import { setTimeout as sleep } from 'node:timers/promises';
import { config } from '../config.js';

/** Simula a rede móvel em desenvolvimento. Envie `x-no-latency: 1` para desligar em uma chamada. */
export const latency: RequestHandler = async (req, _res, next) => {
  const { min, max } = config.latency;
  if (max > 0 && !req.header('x-no-latency')) {
    await sleep(min + Math.random() * (max - min));
  }
  next();
};
