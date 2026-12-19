const express = require('express');

/**
 * Ruta de la HU-14 (SDD 5.3). La inicia el Reloj del sistema: ejecuta una pasada de
 * vigilancia y responde con el número de alertas registradas.
 *
 * @param {import('../services/IncidentDeadlineService').IncidentDeadlineService} service
 * @returns {import('express').Router} La ruta, para montarla en /incidents/deadline-check.
 */
function createIncidentDeadlineRoutes(service) {
  const routes = express.Router();

  routes.post('/', (req, res) => {
    res.status(200).json({ alerted: service.watchDeadlines() });
  });

  return routes;
}

module.exports = { createIncidentDeadlineRoutes };
