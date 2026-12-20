const request = require('supertest');
const { createApp } = require('../../src/app');
const { IncidentStatus } = require('../../src/domain/Incident');
const { IncidentRepository } = require('../../src/repositories/IncidentRepository');
const { InMemoryNotificationService } = require('../../src/services/InMemoryNotificationService');
const { fixedClock } = require('../../src/clock');

/** Prepara la aplicación con sus propios avisos y con «ahora» fijado. */
function buildApp(incidentsData, now) {
  const incidents = new IncidentRepository(incidentsData);
  const notifications = new InMemoryNotificationService();
  const app = createApp({ incidents, notifications, clock: fixedClock(now) });
  return { app, incidents, notifications };
}

const severe = {
  id: 1, type: 'desbordado', severe: true, receivedAt: '2026-12-07T10:00:00',
};

describe('HU-14 · POST /incidents/deadline-check', () => {
  test('HU-14 CA1 · 200 con una alerta si un grave lleva 24 h sin resolver', async () => {
    const { app, notifications } = buildApp([severe], '2026-12-08T10:00:00');

    const response = await request(app).post('/incidents/deadline-check');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ alerted: 1 });
    expect(notifications.pending).toHaveLength(1);
  });

  test('HU-14 CA2 · 200 sin alertas si el grave está resuelto', async () => {
    const { app } = buildApp([{ ...severe, status: IncidentStatus.RESOLVED }], '2026-12-08T10:00:00');

    const response = await request(app).post('/incidents/deadline-check');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ alerted: 0 });
  });

  test('HU-14 CA3 · 200 sin alertas si el aviso no es grave', async () => {
    const { app } = buildApp([{ ...severe, type: 'sucio', severe: false }], '2026-12-08T10:00:00');

    const response = await request(app).post('/incidents/deadline-check');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ alerted: 0 });
  });

  test('HU-14 RN-08 · 200 sin alertas a las 23 h 59 min de recibido', async () => {
    const { app } = buildApp([severe], '2026-12-08T09:59:00');

    const response = await request(app).post('/incidents/deadline-check');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ alerted: 0 });
  });

  test('HU-14 · una segunda petición no vuelve a alertar del mismo aviso', async () => {
    const { app } = buildApp([severe], '2026-12-08T10:00:00');

    await request(app).post('/incidents/deadline-check');
    const second = await request(app).post('/incidents/deadline-check');

    expect(second.status).toBe(200);
    expect(second.body).toEqual({ alerted: 0 });
  });

  test('HU-14 · GET no existe: 404 con su motivo', async () => {
    const { app } = buildApp([], '2026-12-08T10:00:00');

    const response = await request(app).get('/incidents/deadline-check');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ reason: 'No existe GET /incidents/deadline-check' });
  });
});
