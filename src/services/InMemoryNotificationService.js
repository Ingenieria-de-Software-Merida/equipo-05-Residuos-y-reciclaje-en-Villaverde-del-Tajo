/**
 * Implementación falsa del servicio de notificaciones (SDD ServicioNotificaciones):
 * guarda en una lista las notificaciones pendientes en lugar de enviarlas.
 */
class InMemoryNotificationService {
  constructor() {
    this.pending = [];
  }

  /**
   * @param {Array<string>} recipients Destinatarios de la notificación.
   * @param {object} event Evento que la provoca.
   */
  registerPending(recipients, event) {
    this.pending.push({ recipients, event });
  }
}

module.exports = { InMemoryNotificationService };
