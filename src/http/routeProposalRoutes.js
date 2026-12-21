const express = require('express');

// Módulo Recogida · HU-06. POST /routes/tomorrow-proposal → 200 con la propuesta de la ruta de mañana.
function routeProposalRoutes({ routeProposalService }) {
  const router = express.Router();
  router.post('/routes/tomorrow-proposal', (_req, res) => {
    res.status(200).json(routeProposalService.proposeForTomorrow());
  });
  return router;
}

module.exports = { routeProposalRoutes };
