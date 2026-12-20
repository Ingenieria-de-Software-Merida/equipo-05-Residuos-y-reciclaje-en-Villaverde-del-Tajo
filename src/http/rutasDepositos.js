const express = require('express');

function crearRutasDepositos(servicio) {
  const rutas = express.Router();

  rutas.post('/', (req, res) => {
    const { deposito, restante } = servicio.registrarDeposito(req.body);
    res.status(201).json({ ...deposito, restante });
  });

  return rutas;
}

module.exports = { crearRutasDepositos };
