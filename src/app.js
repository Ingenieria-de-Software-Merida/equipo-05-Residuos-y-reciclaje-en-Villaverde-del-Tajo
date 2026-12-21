const express = require('express');
const { BusinessRuleError } = require('./domain/BusinessRuleError');
const { IncidentDeadlineService } = require('./services/IncidentDeadlineService');
const { createIncidentDeadlineRoutes } = require('./http/incidentDeadlineRoutes');
// Tutorial HU-12: estas tres líneas se borran antes de la v1.0.0.
const { GeneralBookingPolicy } = require('./services/GeneralBookingPolicy');
const { RoomBookingService } = require('./services/RoomBookingService');
const { createRoomBookingRoutes } = require('./http/roomBookingRoutes');
// HU-16
const { PoliticaCupoAnual } = require('./services/PoliticaCupoAnual');
const { ServicioPuntoLimpio } = require('./services/ServicioPuntoLimpio');
const { crearRutasDepositos } = require('./http/rutasDepositos');
// HU-06
const { RouteProposalService } = require('./services/RouteProposalService');
const { createRouteProposalRoutes } = require('./http/routeProposalRoutes');

/**
 * Crea la aplicación Express sin ponerla en marcha.
 * Así las pruebas HTTP la reciben con sus propios datos y la usan con Supertest
 * sin abrir ningún puerto.
 *
 * @param {object} dependencies Repositorios en memoria, reloj y servicios externos
 *   que necesitan las rutas de cada historia.
 * @returns {import('express').Express} La aplicación, lista para escuchar o para probar.
 */
function createApp(dependencies = {}) {
  const app = express();
  app.use(express.json());

  // Rutas de cada historia (capa http): se crea su servicio con sus dependencias y se
  // montan sus rutas.
  // Tutorial HU-12 · Reservar sala: este bloque se borra antes de la v1.0.0.
  const roomBookingService = new RoomBookingService({
    rooms: dependencies.rooms,
    bookings: dependencies.bookings,
    notices: dependencies.notices,
    policy: new GeneralBookingPolicy({ clock: dependencies.clock }),
  });
  app.use('/room-bookings', createRoomBookingRoutes(roomBookingService));

  // HU-14 · Vigilar plazo de avisos graves (CU-14).
  const incidentDeadlineService = new IncidentDeadlineService({
    incidents: dependencies.incidents,
    notifications: dependencies.notifications,
    clock: dependencies.clock,
  });
  app.use('/incidents/deadline-check', createIncidentDeadlineRoutes(incidentDeadlineService));
  // HU-16
  if (dependencies.depositos) {
    const servicioPuntoLimpio = new ServicioPuntoLimpio({
      depositos: dependencies.depositos,
      padron: dependencies.padron,
      politica: new PoliticaCupoAnual(),
      reloj: dependencies.clock,
    });
    app.use('/depositos', crearRutasDepositos(servicioPuntoLimpio));
  }
  // HU-06 · Ruta de mañana (CU-06).
  if (dependencies.containers) {
    const routeProposalService = new RouteProposalService({
      containerRepository: dependencies.containers,
      truckRepository: dependencies.trucks,
      clock: dependencies.clock,
    });
    app.use('/routes/tomorrow-proposal', createRouteProposalRoutes(routeProposalService));
  }
  app.use((req, res) => {
    res.status(404).json({ reason: `No existe ${req.method} ${req.path}` });
  });

  // Convierte los errores en respuestas: un BusinessRuleError lleva su código y su motivo.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (error instanceof BusinessRuleError) {
      res.status(error.status).json({ reason: error.message });
    } else if (error.type === 'entity.parse.failed') {
      res.status(400).json({ reason: 'El cuerpo de la petición no es JSON válido' });
    } else {
      console.error(error);
      res.status(500).json({ reason: 'Error interno del servidor' });
    }
  });

  return app;
}

module.exports = { createApp };
