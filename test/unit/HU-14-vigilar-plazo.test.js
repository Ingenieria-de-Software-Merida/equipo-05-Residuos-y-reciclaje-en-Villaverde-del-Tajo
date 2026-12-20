const { Incident, IncidentStatus } = require('../../src/domain/Incident');
const { IncidentRepository, AlertMark } = require('../../src/repositories/IncidentRepository');
const { IncidentDeadlineService, ALERT_RECIPIENTS } = require('../../src/services/IncidentDeadlineService');
const { InMemoryNotificationService } = require('../../src/services/InMemoryNotificationService');
const { fixedClock } = require('../../src/clock');

const RECEIVED_AT = '2026-12-07T10:00:00';

/** Prepara los avisos, las notificaciones y el servicio con «ahora» fijado. */
function setUp(incidentsData, now) {
  const incidents = new IncidentRepository(incidentsData);
  const notifications = new InMemoryNotificationService();
  const service = new IncidentDeadlineService({
    incidents, notifications, clock: fixedClock(now),
  });
  return { incidents, notifications, service };
}

/** Un aviso grave recibido el 7/12 a las 10:00, con los datos que se quieran cambiar. */
function severeIncident(overrides = {}) {
  return {
    id: 1, type: 'desbordado', severe: true, receivedAt: RECEIVED_AT, ...overrides,
  };
}

describe('HU-14 · Incident (clase del dominio)', () => {
  test('HU-14 RN-08 · el plazo vence a las 24 h exactas de recibirlo', () => {
    const incident = new Incident(severeIncident());
    expect(incident.isOverdue(new Date('2026-12-08T10:00:00'))).toBe(true);
  });

  test('HU-14 RN-08 · el plazo no ha vencido un minuto antes de las 24 h', () => {
    const incident = new Incident(severeIncident());
    expect(incident.isOverdue(new Date('2026-12-08T09:59:00'))).toBe(false);
  });

  test('HU-14 · un aviso resuelto ya no está abierto', () => {
    const incident = new Incident(severeIncident({ status: IncidentStatus.RESOLVED }));
    expect(incident.isOpen()).toBe(false);
  });
});

describe('HU-14 · un criterio, una prueba', () => {
  test('HU-14 CA1 · alerta al técnico y a la jefatura de un grave sin resolver a las 24 h', () => {
    const { service, notifications } = setUp([severeIncident()], '2026-12-08T10:00:00');

    expect(service.watchDeadlines()).toBe(1);
    expect(notifications.pending).toEqual([
      { recipients: ['technician', 'service-head'], event: { type: 'DEADLINE_EXPIRED', incident: 1 } },
    ]);
  });

  test('HU-14 CA2 · no alerta de un grave que se resolvió a las 20:00 del mismo día', () => {
    const { service, notifications } = setUp(
      [severeIncident({ status: IncidentStatus.RESOLVED })],
      '2026-12-08T10:00:00',
    );

    expect(service.watchDeadlines()).toBe(0);
    expect(notifications.pending).toEqual([]);
  });

  test('HU-14 CA3 · no alerta de un aviso no grave sin resolver tras 24 h', () => {
    const { service, notifications } = setUp(
      [severeIncident({ type: 'sucio', severe: false })],
      '2026-12-08T10:00:00',
    );

    expect(service.watchDeadlines()).toBe(0);
    expect(notifications.pending).toEqual([]);
  });
});

describe('HU-14 · particiones de equivalencia', () => {
  test.each([
    ['grave recibido', { status: IncidentStatus.RECEIVED }, 1],
    ['grave en revisión', { status: IncidentStatus.UNDER_REVIEW }, 1],
    ['grave asignado', { status: IncidentStatus.ASSIGNED }, 1],
    ['grave resuelto', { status: IncidentStatus.RESOLVED }, 0],
    ['no grave abierto', { severe: false }, 0],
    ['grave ya alertado', { alertedAt: '2026-12-08T10:00:00' }, 0],
  ])('HU-14 CA1 · %s con 25 h de antigüedad: %i alerta(s)', (name, overrides, expected) => {
    const { service } = setUp([severeIncident(overrides)], '2026-12-08T11:00:00');

    expect(service.watchDeadlines()).toBe(expected);
  });
});

describe('HU-14 · valores límite', () => {
  test.each([
    ['23 h 59 min', '2026-12-08T09:59:00', 0],
    ['24 h exactas', '2026-12-08T10:00:00', 1],
    ['24 h 1 min', '2026-12-08T10:01:00', 1],
  ])('HU-14 RN-08 · con %s desde la recepción: %i alerta(s)', (name, now, expected) => {
    const { service } = setUp([severeIncident()], now);

    expect(service.watchDeadlines()).toBe(expected);
  });
});

describe('HU-14 · entradas inválidas y casos extremos', () => {
  test('HU-14 · sin avisos no hay alertas ni notificaciones', () => {
    const { service, notifications } = setUp([], '2026-12-08T10:00:00');

    expect(service.watchDeadlines()).toBe(0);
    expect(notifications.pending).toEqual([]);
  });

  test('HU-14 · marcar un aviso que no existe devuelve NOT_FOUND', () => {
    const { incidents } = setUp([], '2026-12-08T10:00:00');

    expect(incidents.markAlerted(99, new Date('2026-12-08T10:00:00'))).toBe(AlertMark.NOT_FOUND);
  });

  test('HU-14 · el reloj se ejecuta dos veces y el aviso se alerta una sola vez', () => {
    const { service, notifications } = setUp([severeIncident()], '2026-12-08T10:00:00');

    expect(service.watchDeadlines()).toBe(1);
    expect(service.watchDeadlines()).toBe(0);
    expect(notifications.pending).toHaveLength(1);
  });

  test('HU-14 · marcar dos veces el mismo aviso devuelve ALREADY_ALERTED la segunda', () => {
    const { incidents } = setUp([severeIncident()], '2026-12-08T10:00:00');
    const now = new Date('2026-12-08T10:00:00');

    expect(incidents.markAlerted(1, now)).toBe(AlertMark.MARKED);
    expect(incidents.markAlerted(1, now)).toBe(AlertMark.ALREADY_ALERTED);
  });

  test('HU-14 · marcar un aviso resuelto devuelve RESOLVED', () => {
    const { incidents } = setUp([severeIncident({ status: IncidentStatus.RESOLVED })], '2026-12-08T10:00:00');

    expect(incidents.markAlerted(1, new Date('2026-12-08T10:00:00'))).toBe(AlertMark.RESOLVED);
  });
});

describe('HU-14 · dobles de prueba', () => {
  test('HU-14 CA1 · mock: avisa una vez, a técnico y jefatura, con el aviso vencido', () => {
    const incidents = new IncidentRepository([severeIncident({ id: 7 })]);
    const notifications = { registerPending: jest.fn() };
    const service = new IncidentDeadlineService({
      incidents, notifications, clock: fixedClock('2026-12-08T10:00:00'),
    });

    service.watchDeadlines();

    expect(notifications.registerPending).toHaveBeenCalledTimes(1);
    expect(notifications.registerPending).toHaveBeenCalledWith(
      ALERT_RECIPIENTS,
      { type: 'DEADLINE_EXPIRED', incident: 7 },
    );
  });

  test('HU-14 · mock: si el técnico lo resuelve entretanto, no se avisa', () => {
    const incidents = {
      findSevereOverdue: () => [{ id: 1 }],
      markAlerted: () => AlertMark.RESOLVED,
    };
    const notifications = { registerPending: jest.fn() };
    const service = new IncidentDeadlineService({
      incidents, notifications, clock: fixedClock('2026-12-08T10:00:00'),
    });

    expect(service.watchDeadlines()).toBe(0);
    expect(notifications.registerPending).not.toHaveBeenCalled();
  });

  test('HU-14 CA1 · fake: dos avisos vencidos generan dos notificaciones pendientes', () => {
    const { service, notifications } = setUp(
      [severeIncident({ id: 1 }), severeIncident({ id: 2, type: 'roto' })],
      '2026-12-08T12:00:00',
    );

    expect(service.watchDeadlines()).toBe(2);
    expect(notifications.pending.map((entry) => entry.event.incident)).toEqual([1, 2]);
  });
});
