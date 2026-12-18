import { parentPort, workerData } from 'node:worker_threads';
import { check } from './diagnose.mjs';
parentPort.postMessage(await check());
