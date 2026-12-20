const { AlertMark } = require('../repositories/IncidentRepository');

/** A quién se alerta cuando vence el plazo de un aviso grave (SRS HU-14 CA1). */
const ALERT_RECIPIENTS = ['technician', 'service-head'];

/**
 * Vigilancia del plazo de los avisos graves (SDD 2.2, ServicioIncidencias.vigilarPlazoGraves;
 * CU-14, secuencia 3). Coordina el repositorio, el reloj y las notificaciones, sin decidir
 * por sí mismo ni guardar datos.
 */
class IncidentDeadlineService {
  /**
   * @param {object} dependencies
   * @param {import('../repositories/IncidentRepository').IncidentRepository} dependencies.incidents
   *   Avisos de los vecinos.
   * @param {{registerPending: function(Array<string>, object): void}} dependencies.notifications
   *   Servicio de notificaciones (ServicioNotificaciones).
   * @param {{now: function(): Date}} dependencies.clock Reloj.
   */
  constructor({ incidents, notifications, clock }) {
    this.incidents = incidents;
    this.notifications = notifications;
    this.clock = clock;
  }

  /**
   * Una pasada del Reloj del sistema: alerta al técnico y a la jefatura de cada aviso grave
   * con el plazo vencido, una sola vez por aviso.
   *
   * @returns {number} Número de alertas registradas.
   */
  watchDeadlines() {
    const now = this.clock.now();
    let alerted = 0;
    this.incidents.findSevereOverdue(now).forEach((incident) => {
      const mark = this.incidents.markAlerted(incident.id, now);
      if (mark === AlertMark.MARKED) {
        this.notifications.registerPending(ALERT_RECIPIENTS, {
          type: 'DEADLINE_EXPIRED',
          incident: incident.id,
        });
        alerted += 1;
      }
    });
    return alerted;
  }
}

module.exports = { IncidentDeadlineService, ALERT_RECIPIENTS };
