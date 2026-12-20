const { InMemoryRepository } = require('./InMemoryRepository');
const { Incident } = require('../domain/Incident');

/** Resultado de marcar un aviso como alertado (SDD 2.4, marcarAlertado). */
const AlertMark = Object.freeze({
  MARKED: 'MARKED',
  ALREADY_ALERTED: 'ALREADY_ALERTED',
  RESOLVED: 'RESOLVED',
  NOT_FOUND: 'NOT_FOUND',
});

/**
 * Repositorio de avisos (SDD RepositorioAvisos) con las dos operaciones de la HU-14.
 */
class IncidentRepository extends InMemoryRepository {
  /**
   * @param {Array<object>} initialItems Avisos o datos de avisos (por ejemplo, los precargados).
   */
  constructor(initialItems = []) {
    super(initialItems.map((item) => (item instanceof Incident ? item : new Incident(item))));
  }

  /**
   * @param {Date} now Instante actual.
   * @returns {Array<Incident>} Avisos graves, abiertos y sin alertar con el plazo de 24 h vencido.
   */
  findSevereOverdue(now) {
    return this.findAll((incident) => incident.needsDeadlineAlert(now));
  }

  /**
   * Marca un aviso como alertado solo si sigue abierto y sin alertar, para que nunca
   * se alerte dos veces del mismo aviso.
   *
   * @param {number} id Identificador del aviso.
   * @param {Date} now Instante de la alerta.
   * @returns {string} Uno de AlertMark.
   */
  markAlerted(id, now) {
    const incident = this.findById(id);
    if (incident === null) {
      return AlertMark.NOT_FOUND;
    }
    if (!incident.isOpen()) {
      return AlertMark.RESOLVED;
    }
    if (incident.alertedAt !== null) {
      return AlertMark.ALREADY_ALERTED;
    }
    incident.alertedAt = now;
    return AlertMark.MARKED;
  }
}

module.exports = { IncidentRepository, AlertMark };
