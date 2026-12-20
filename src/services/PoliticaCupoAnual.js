const { TipoResiduo, UNIDAD_POR_TIPO } = require('../domain/Deposito');

// Cupos por persona y año acordados en la entrevista (P-17)
const CUPOS_ANUALES = Object.freeze({
  [TipoResiduo.ESCOMBROS]: 500,
  [TipoResiduo.ELECTRODOMESTICOS]: 5,
  [TipoResiduo.RECICLABLES]: 300,
});

const ResultadoCupo = Object.freeze({
  ADMISIBLE: 'ADMISIBLE',
  SIN_LIMITE: 'SIN_LIMITE',
  DATOS: 'DATOS',
});

const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';

function esDniValido(dni) {
  if (typeof dni !== 'string' || !/^\d{8}[A-Z]$/.test(dni)) {
    return false;
  }
  return LETRAS_DNI[Number(dni.slice(0, 8)) % 23] === dni[8];
}

// PoliticaCupoAnual (Strategy, realiza PoliticaCupo). Solo mira la solicitud, no los depósitos anteriores.
class PoliticaCupoAnual {
  evaluar(solicitud) {
    if (!esDniValido(solicitud.dni)) {
      return { resultado: ResultadoCupo.DATOS, motivo: 'El DNI no es válido' };
    }
    if (!Object.values(TipoResiduo).includes(solicitud.tipo)) {
      return { resultado: ResultadoCupo.DATOS, motivo: 'El tipo de residuo no es válido' };
    }
    const { cantidad } = solicitud;
    if (typeof cantidad !== 'number' || !Number.isFinite(cantidad) || cantidad <= 0) {
      return { resultado: ResultadoCupo.DATOS, motivo: 'La cantidad tiene que ser mayor que 0' };
    }
    if (UNIDAD_POR_TIPO[solicitud.tipo] === 'unidades' && !Number.isInteger(cantidad)) {
      return { resultado: ResultadoCupo.DATOS, motivo: 'Los electrodomésticos se cuentan en unidades enteras' };
    }
    if (!(solicitud.tipo in CUPOS_ANUALES)) {
      return { resultado: ResultadoCupo.SIN_LIMITE };
    }
    return { resultado: ResultadoCupo.ADMISIBLE, limite: CUPOS_ANUALES[solicitud.tipo] };
  }
}

module.exports = {
  PoliticaCupoAnual, ResultadoCupo, CUPOS_ANUALES, esDniValido,
};
