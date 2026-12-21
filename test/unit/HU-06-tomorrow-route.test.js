const { Container } = require('../../src/domain/Container');
const { Truck } = require('../../src/domain/Truck');
const { RouteProposalService } = require('../../src/services/RouteProposalService');
const { InMemoryRepository } = require('../../src/repositories/InMemoryRepository');
const { fixedClock } = require('../../src/clock');

// «Hoy» es lunes 21/12/2026, así que «mañana» es martes 22/12/2026 (weekday 2).
const TODAY = '2026-12-21T10:00:00Z';

function setUp({ containers, trucks }) {
  const containerRepository = new InMemoryRepository();
  const truckRepository = new InMemoryRepository();
  containers.forEach((c) => containerRepository.save(new Container(c)));
  trucks.forEach((t) => truckRepository.save(new Truck(t)));
  return new RouteProposalService({ containerRepository, truckRepository, clock: fixedClock(TODAY) });
}

const envasesTruck = { id: 1, type: 'envases' };
const idsOf = (proposal) => proposal.routes.flatMap((r) => r.containers.map((c) => c.id));

describe('HU-06 · ruta de mañana', () => {
  test('HU-06 CA1 · un contenedor de envases al 80 % figura en la ruta del camión de envases', () => {
    const service = setUp({ containers: [{ id: 1, type: 'envases', neighborhood: 'Centro', level: 80 }], trucks: [envasesTruck] });
    const proposal = service.proposeForTomorrow();
    expect(proposal.date).toBe('2026-12-22');
    expect(proposal.routes).toEqual([
      { type: 'envases', truckId: 1, containers: [{ id: 1, level: 80, reason: 'NIVEL' }] },
    ]);
  });

  test('HU-06 CA2 · un contenedor al 79 % no se añade por nivel', () => {
    const service = setUp({ containers: [{ id: 2, type: 'envases', neighborhood: 'Centro', level: 79 }], trucks: [envasesTruck] });
    expect(service.proposeForTomorrow().routes).toEqual([]);
  });

  test('HU-06 CA3 · un contenedor sin sensor se incluye en su día de frecuencia fija', () => {
    const service = setUp({
      containers: [{ id: 3, type: 'resto', neighborhood: 'Norte', hasSensor: false, collectionDays: [2] }],
      trucks: [{ id: 3, type: 'resto' }],
    });
    expect(service.proposeForTomorrow().routes[0].containers).toEqual([{ id: 3, level: null, reason: 'FRECUENCIA_SEMANAL' }]);
  });

  test('HU-06 CA3 · un contenedor sin sensor no se incluye otro día de la semana', () => {
    const service = setUp({
      containers: [{ id: 3, type: 'resto', neighborhood: 'Norte', hasSensor: false, collectionDays: [4] }],
      trucks: [{ id: 3, type: 'resto' }],
    });
    expect(service.proposeForTomorrow().routes).toEqual([]);
  });

  describe('HU-06 RN-05 · valores límite del nivel', () => {
    test.each([
      [78, 0], [79, 0], [80, 1], [81, 1], [100, 1],
    ])('HU-06 RN-05 · con un nivel del %i %%: %i contenedor(es) en la ruta', (level, expected) => {
      const service = setUp({ containers: [{ id: 1, type: 'envases', neighborhood: 'Centro', level }], trucks: [envasesTruck] });
      expect(idsOf(service.proposeForTomorrow())).toHaveLength(expected);
    });
  });

  test('HU-06 RN-01 · cada contenedor va al camión de su tipo', () => {
    const service = setUp({
      containers: [
        { id: 1, type: 'envases', neighborhood: 'Centro', level: 90 },
        { id: 2, type: 'papel', neighborhood: 'Centro', level: 85 },
      ],
      trucks: [envasesTruck, { id: 2, type: 'papel' }],
    });
    const trucks = Object.fromEntries(service.proposeForTomorrow().routes.map((r) => [r.type, r.truckId]));
    expect(trucks).toEqual({ envases: 1, papel: 2 });
  });

  test('HU-06 RN-01 · sin camión del tipo, la ruta queda sin camión asignado', () => {
    const service = setUp({ containers: [{ id: 1, type: 'vidrio', neighborhood: 'Centro', level: 90 }], trucks: [envasesTruck] });
    expect(service.proposeForTomorrow().routes[0].truckId).toBeNull();
  });

  test('HU-06 RN-01 · un camión averiado no se asigna', () => {
    const service = setUp({
      containers: [{ id: 1, type: 'envases', neighborhood: 'Centro', level: 90 }],
      trucks: [{ id: 1, type: 'envases', broken: true }, { id: 9, type: 'envases' }],
    });
    expect(service.proposeForTomorrow().routes[0].truckId).toBe(9);
  });
});
