// Camión (SDD 2.1 · Camion). RN-01: un camión solo recoge contenedores de su tipo.
class Truck {
  constructor({ id, type, broken = false }) {
    this.id = id;
    this.type = type;
    this.broken = broken;
  }

  admits(container) {
    return !this.broken && this.type === container.type;
  }
}

module.exports = { Truck };
