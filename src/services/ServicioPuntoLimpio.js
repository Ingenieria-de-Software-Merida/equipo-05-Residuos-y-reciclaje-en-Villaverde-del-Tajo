const { BusinessRuleError } = require('../domain/BusinessRuleError');
const { Deposito } = require('../domain/Deposito');
const { ResultadoCupo } = require('./PoliticaCupoAnual');
const { ResultadoPadron } = require('./PadronEnMemoria');
const { ResultadoDeposito } = require('../repositories/RepositorioDepositos');

// ServicioPuntoLimpio. Coordina padrón, política y repositorio
class ServicioPuntoLimpio {
  constructor({
    depositos, padron, politica, reloj,
  }) {
    this.depositos = depositos;
    this.padron = padron;
    this.politica = politica;
    this.reloj = reloj;
  }

  registrarDeposito(solicitud = {}) {
    const { resultado, motivo, limite } = this.politica.evaluar(solicitud);
    if (resultado === ResultadoCupo.DATOS) {
      throw new BusinessRuleError(400, motivo);
    }
    if (this.padron.consultarEmpadronamiento(solicitud.dni) !== ResultadoPadron.EMPADRONADO) {
      throw new BusinessRuleError(403, 'La persona no está empadronada');
    }

    const deposito = new Deposito({
      dni: solicitud.dni,
      tipo: solicitud.tipo,
      cantidad: solicitud.cantidad,
      fecha: this.reloj.now().toISOString(),
      idOperacion: solicitud.idOperacion,
    });
    const salida = this.depositos.registrarSiDentroDeCupo(
      deposito,
      resultado === ResultadoCupo.SIN_LIMITE ? null : limite,
    );

    if (salida.resultado === ResultadoDeposito.DUPLICADO) {
      throw new BusinessRuleError(409, 'La operación ya estaba registrada');
    }
    if (salida.resultado === ResultadoDeposito.CUPO_SUPERADO) {
      throw new BusinessRuleError(
        409,
        `Se supera el cupo anual de ${deposito.tipo}: le quedan ${salida.restante} ${deposito.unidad}`,
      );
    }
    return { deposito: salida.deposito, restante: salida.restante };
  }
}

module.exports = { ServicioPuntoLimpio };
