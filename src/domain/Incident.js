/** Estados de un aviso (SRS P-09): Recibido, En revisión, Asignado y Resuelto. */
const IncidentStatus = Object.freeze({
  RECEIVED: 'RECEIVED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  ASSIGNED: 'ASSIGNED',
  RESOLVED: 'RESOLVED',
});

/** Plazo para atender un aviso grave, en horas naturales (RN-08). */
const DEADLINE_HOURS = 24;
const HOUR_MS = 60 * 60 * 1000;

/**
 * Aviso de un vecino (SDD 2.1, Aviso). En la HU-14 solo interesa su plazo de 24 h.
 */
class Incident {
  /**
   * @param {object} data
   * @param {number} [data.id] Identificador; si falta, el repositorio le asigna uno.
   * @param {string} [data.type] Tipo de problema: roto, sucio, desbordado o mal olor.
   * @param {boolean} [data.severe] true si es grave (RN-08 y RN-16).
   * @param {string} [data.status] Uno de IncidentStatus.
   * @param {string|Date} data.receivedAt Instante en que se recibió.
   * @param {string|Date|null} [data.alertedAt] Instante de la alerta de plazo, o null.
   */
  constructor({
    id, type, severe = false, status = IncidentStatus.RECEIVED, receivedAt, alertedAt = null,
  } = {}) {
    this.id = id;
    this.type = type;
    this.severe = severe;
    this.status = status;
    this.receivedAt = new Date(receivedAt);
    this.alertedAt = alertedAt === null ? null : new Date(alertedAt);
  }

  /** @returns {boolean} true si el aviso todavía no está resuelto. */
  isOpen() {
    return this.status !== IncidentStatus.RESOLVED;
  }

  /**
   * El plazo vence cuando han pasado 24 horas completas desde la recepción:
   * a las 24:00 exactas ya está vencido (RN-08).
   *
   * @param {Date} now Instante actual.
   * @returns {boolean} true si el plazo de 24 h ha vencido.
   */
  isOverdue(now) {
    return now.getTime() - this.receivedAt.getTime() >= DEADLINE_HOURS * HOUR_MS;
  }

  /**
   * @param {Date} now Instante actual.
   * @returns {boolean} true si es grave, está abierto, su plazo ha vencido y no se ha alertado.
   */
  needsDeadlineAlert(now) {
    return this.severe && this.isOpen() && this.alertedAt === null && this.isOverdue(now);
  }
}

module.exports = { Incident, IncidentStatus, DEADLINE_HOURS };
