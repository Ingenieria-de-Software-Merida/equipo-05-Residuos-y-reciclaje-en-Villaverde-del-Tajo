const ResultadoPadron = Object.freeze({
  EMPADRONADO: 'EMPADRONADO',
  NO_EMPADRONADO: 'NO_EMPADRONADO',
});

// Padrón falso (PuertoPadron): una lista de DNI empadronados
class PadronEnMemoria {
  constructor(dnisEmpadronados = []) {
    this.empadronados = new Set(dnisEmpadronados);
  }

  consultarEmpadronamiento(dni) {
    return this.empadronados.has(dni) ? ResultadoPadron.EMPADRONADO : ResultadoPadron.NO_EMPADRONADO;
  }
}

module.exports = { PadronEnMemoria, ResultadoPadron };
