const request = require('supertest');
const { createApp } = require('../../src/app');
const { fixedClock } = require('../../src/clock');
const { Container } = require('../../src/domain/Container');
const { Truck } = require('../../src/domain/Truck');
const { InMemoryRepository } = require('../../src/repositories/InMemoryRepository');

function buildApp(containers) {
  return createApp({
    containers: new InMemoryRepository(containers.map((c) => new Container(c))),
    trucks: new InMemoryRepository([new Truck({ id: 1, type: 'envases' }), new Truck({ id: 3, type: 'resto' })]),
    clock: fixedClock('2026-12-21T10:00:00Z'),
  });
}

describe('HU-06 · POST /routes/tomorrow-proposal', () => {
  test('HU-06 CA1 · 200 con el contenedor al 80 % en la ruta del camión de envases', async () => {
    const res = await request(buildApp([{ id: 1, type: 'envases', neighborhood: 'Centro', level: 80 }])).post('/routes/tomorrow-proposal');
    expect(res.status).toBe(200);
    expect(res.body.routes).toEqual([{ type: 'envases', truckId: 1, containers: [{ id: 1, level: 80, reason: 'NIVEL' }] }]);
  });

  test('HU-06 CA2 · 200 sin rutas si el contenedor está al 79 %', async () => {
    const res = await request(buildApp([{ id: 2, type: 'envases', neighborhood: 'Centro', level: 79 }])).post('/routes/tomorrow-proposal');
    expect(res.status).toBe(200);
    expect(res.body.routes).toEqual([]);
  });

  test('HU-06 CA3 · 200 con el contenedor sin sensor por su frecuencia fija semanal', async () => {
    const res = await request(buildApp([{ id: 3, type: 'resto', neighborhood: 'Norte', hasSensor: false, collectionDays: [2] }])).post('/routes/tomorrow-proposal');
    expect(res.status).toBe(200);
    expect(res.body.routes[0].containers).toEqual([{ id: 3, level: null, reason: 'FRECUENCIA_SEMANAL' }]);
  });

  test('HU-06 · GET no existe: 404 con su motivo', async () => {
    const res = await request(buildApp([])).get('/routes/tomorrow-proposal');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ reason: 'No existe GET /routes/tomorrow-proposal' });
  });
});
