// Tipos de residuo del punto limpio y su unidad
const TipoResiduo = Object.freeze({
  ESCOMBROS: 'escombros',
  ELECTRODOMESTICOS: 'electrodomesticos',
  RECICLABLES: 'reciclables',
  ACEITE: 'aceite',
  PILAS: 'pilas',
});

const UNIDAD_POR_TIPO = Object.freeze({
  [TipoResiduo.ESCOMBROS]: 'kg',
  [TipoResiduo.ELECTRODOMESTICOS]: 'unidades',
  [TipoResiduo.RECICLABLES]: 'kg',
  [TipoResiduo.ACEITE]: 'kg',
  [TipoResiduo.PILAS]: 'kg',
});

// Clase Deposito del SDD (2.2)
class Deposito {
  constructor({
    id, dni, tipo, cantidad, fecha, idOperacion,
  }) {
    this.id = id;
    this.dni = dni;
    this.tipo = tipo;
    this.cantidad = cantidad;
    this.unidad = UNIDAD_POR_TIPO[tipo];
    this.fecha = fecha;
    this.idOperacion = idOperacion;
  }

  // el cupo va por año natural
  anio() {
    return new Date(this.fecha).getFullYear();
  }
}

module.exports = { Deposito, TipoResiduo, UNIDAD_POR_TIPO };
