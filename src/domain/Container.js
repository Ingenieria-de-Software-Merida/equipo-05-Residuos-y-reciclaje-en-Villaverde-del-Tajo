// Contenedor (SDD 2.1 · Contenedor). RN-05: con un nivel >= 80 % entra en la ruta del día siguiente.
const COLLECTION_THRESHOLD = 80;

class Container {
  constructor({ id, type, neighborhood, level = null, hasSensor = true, collectionDays = [] }) {
    this.id = id;
    this.type = type;
    this.neighborhood = neighborhood;
    this.level = level;
    this.hasSensor = hasSensor;
    // Días de la semana (0 = domingo … 6 = sábado) de su frecuencia fija (P-07, P-12)
    this.collectionDays = collectionDays;
  }

  needsCollection() {
    return this.hasSensor && this.level !== null && this.level >= COLLECTION_THRESHOLD;
  }

  isOnFixedScheduleFor(weekday) {
    return !this.hasSensor && this.collectionDays.includes(weekday);
  }
}

module.exports = { Container, COLLECTION_THRESHOLD };
