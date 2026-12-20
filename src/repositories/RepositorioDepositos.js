const { InMemoryRepository } = require('./InMemoryRepository');
const { Deposito } = require('../domain/Deposito');

const ResultadoDeposito = Object.freeze({
  REGISTRADO: 'REGISTRADO',
  CUPO_SUPERADO: 'CUPO_SUPERADO',
  DUPLICADO: 'DUPLICADO',
});

// RepositorioDepositos. Comprueba el cupo y guarda a la vez (ADR-02)
class RepositorioDepositos extends InMemoryRepository {
  constructor(depositosIniciales = []) {
    super(depositosIniciales.map((datos) => (datos instanceof Deposito ? datos : new Deposito(datos))));
  }

  consumidoEnAnio(dni, tipo, anio) {
    return this.findAll((d) => d.dni === dni && d.tipo === tipo && d.anio() === anio)
      .reduce((total, d) => total + d.cantidad, 0);
  }

  // limite es null si el tipo no tiene cupo
  registrarSiDentroDeCupo(deposito, limite) {
    if (deposito.idOperacion
      && this.findAll((d) => d.idOperacion === deposito.idOperacion).length > 0) {
      return { resultado: ResultadoDeposito.DUPLICADO, restante: null };
    }
    if (limite === null) {
      return { resultado: ResultadoDeposito.REGISTRADO, deposito: this.save(deposito), restante: null };
    }
    const consumido = this.consumidoEnAnio(deposito.dni, deposito.tipo, deposito.anio());
    if (consumido + deposito.cantidad > limite) {
      return { resultado: ResultadoDeposito.CUPO_SUPERADO, restante: limite - consumido };
    }
    return {
      resultado: ResultadoDeposito.REGISTRADO,
      deposito: this.save(deposito),
      restante: limite - consumido - deposito.cantidad,
    };
  }
}

module.exports = { RepositorioDepositos, ResultadoDeposito };
