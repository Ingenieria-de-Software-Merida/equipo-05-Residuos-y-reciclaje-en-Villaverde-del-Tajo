// ServicioRutas.proponerRutaDelDia (SDD 2.1 y 5.3). Coordina; las reglas están en Container y Truck.
const REASON = { LEVEL: 'NIVEL', WEEKLY: 'FRECUENCIA_SEMANAL' };

class RouteProposalService {
  constructor({ containerRepository, truckRepository, clock }) {
    this.containerRepository = containerRepository;
    this.truckRepository = truckRepository;
    this.clock = clock;
  }

  proposeForTomorrow() {
    const tomorrow = new Date(this.clock.now());
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    const weekday = tomorrow.getUTCDay();

    const trucks = this.truckRepository.findAll();
    const byType = new Map();

    for (const container of this.containerRepository.findAll()) {
      let reason = null;
      if (container.needsCollection()) reason = REASON.LEVEL;
      else if (container.isOnFixedScheduleFor(weekday)) reason = REASON.WEEKLY;
      if (!reason) continue;

      if (!byType.has(container.type)) {
        const truck = trucks.find((t) => t.admits(container));
        byType.set(container.type, { type: container.type, truckId: truck ? truck.id : null, containers: [] });
      }
      byType.get(container.type).containers.push({ id: container.id, level: container.level, reason });
    }

    return { date: tomorrow.toISOString().slice(0, 10), routes: [...byType.values()] };
  }
}

module.exports = { RouteProposalService, REASON };
