const { Deposito } = require('../../src/domain/Deposito');
const { RepositorioDepositos, ResultadoDeposito } = require('../../src/repositories/RepositorioDepositos');
const { PoliticaCupoAnual, ResultadoCupo, esDniValido } = require('../../src/services/PoliticaCupoAnual');
const { ServicioPuntoLimpio } = require('../../src/services/ServicioPuntoLimpio');
const { PadronEnMemoria, ResultadoPadron } = require('../../src/services/PadronEnMemoria');
const { fixedClock } = require('../../src/clock');

// Pruebas unitarias HU-16 (registrar depósito)

const HOY = '2026-12-07T10:00:00Z';
const EMPADRONADO = '12345678Z';
const NO_EMPADRONADO = '33333333P';

function preparar({ depositosIniciales = [], padron = new PadronEnMemoria([EMPADRONADO]) } = {}) {
  const depositos = new RepositorioDepositos(depositosIniciales);
  const servicio = new ServicioPuntoLimpio({
    depositos, padron, politica: new PoliticaCupoAnual(), reloj: fixedClock(HOY),
  });
  return { servicio, depositos };
}

function anterior(tipo, cantidad, fecha = '2026-03-10T10:00:00Z') {
  return {
    dni: EMPADRONADO, tipo, cantidad, fecha,
  };
}

// solicitud del CA1
function solicitudDeposito(cambios = {}) {
  return {
    dni: EMPADRONADO, tipo: 'escombros', cantidad: 150, ...cambios,
  };
}

// dominio
describe('HU-16 · Deposito (dominio)', () => {
  test('HU-16 RN-11 · un depósito de escombros se mide en kg y es del año de su fecha', () => {
    const deposito = new Deposito(anterior('escombros', 150, '2026-12-31T22:00:00Z'));

    expect(deposito.unidad).toBe('kg');
    expect(deposito.anio()).toBe(2026);
  });

  test('HU-16 RN-11 · los electrodomésticos se cuentan en unidades', () => {
    expect(new Deposito(anterior('electrodomesticos', 1)).unidad).toBe('unidades');
  });
});

describe('HU-16 · Registrar depósito (servicio)', () => {
  // criterios de aceptación
  test('HU-16 CA1 · con 300 kg de escombros, deposita 150 kg y le quedan 50 kg', () => {
    const { servicio, depositos } = preparar({ depositosIniciales: [anterior('escombros', 300)] });

    const { deposito, restante } = servicio.registrarDeposito(solicitudDeposito());

    expect(deposito).toMatchObject({
      id: 2, dni: EMPADRONADO, tipo: 'escombros', cantidad: 150, unidad: 'kg',
    });
    expect(restante).toBe(50);
    expect(depositos.consumidoEnAnio(EMPADRONADO, 'escombros', 2026)).toBe(450);
  });

  test('HU-16 CA2 · con 450 kg de escombros, rechaza depositar 100 kg más', () => {
    const { servicio, depositos } = preparar({ depositosIniciales: [anterior('escombros', 450)] });

    expect(() => servicio.registrarDeposito(solicitudDeposito({ cantidad: 100 })))
      .toThrow('Se supera el cupo anual de escombros: le quedan 50 kg');
    expect(depositos.findAll()).toHaveLength(1);
  });

  test('HU-16 CA3 · con 4 electrodomésticos y un cupo de 5, registra uno más y le quedan 0', () => {
    const { servicio } = preparar({ depositosIniciales: [anterior('electrodomesticos', 4)] });

    const { restante } = servicio.registrarDeposito(solicitudDeposito({ tipo: 'electrodomesticos', cantidad: 1 }));

    expect(restante).toBe(0);
  });

  test('HU-16 RN-10 · rechaza a una persona no empadronada', () => {
    const { servicio } = preparar();

    expect(() => servicio.registrarDeposito(solicitudDeposito({ dni: NO_EMPADRONADO })))
      .toThrow('La persona no está empadronada');
  });

  test('HU-16 CU-16 3a · un tipo sin cupo se registra sin límite', () => {
    const { servicio } = preparar();

    const { deposito, restante } = servicio.registrarDeposito(solicitudDeposito({ tipo: 'aceite', cantidad: 900 }));

    expect(deposito.id).toBe(1);
    expect(restante).toBeNull();
  });

  test('HU-16 RN-11 · lo depositado el año anterior no cuenta para el cupo de este año', () => {
    const { servicio } = preparar({ depositosIniciales: [anterior('escombros', 500, '2025-11-10T10:00:00Z')] });

    const { restante } = servicio.registrarDeposito(solicitudDeposito());

    expect(restante).toBe(350);
  });

  test('HU-16 RNF-04 · la misma operación enviada dos veces no se duplica', () => {
    const { servicio, depositos } = preparar();
    servicio.registrarDeposito(solicitudDeposito({ idOperacion: 'op-77' }));

    expect(() => servicio.registrarDeposito(solicitudDeposito({ idOperacion: 'op-77' })))
      .toThrow('La operación ya estaba registrada');
    expect(depositos.findAll()).toHaveLength(1);
  });

  // particiones: tipos con cupo, sin cupo y que no existen
  test.each([
    ['escombros', ResultadoCupo.ADMISIBLE, 500],
    ['electrodomesticos', ResultadoCupo.ADMISIBLE, 5],
    ['reciclables', ResultadoCupo.ADMISIBLE, 300],
    ['pilas', ResultadoCupo.SIN_LIMITE, undefined],
    ['neumaticos', ResultadoCupo.DATOS, undefined],
  ])('HU-16 RN-11 · el tipo %s: resultado %s con límite %s', (tipo, resultado, limite) => {
    const evaluacion = new PoliticaCupoAnual().evaluar(solicitudDeposito({ tipo, cantidad: 1 }));

    expect(evaluacion.resultado).toBe(resultado);
    expect(evaluacion.limite).toBe(limite);
  });

  // valores límite
  test.each([
    ['escombros', 499, 1, true],
    ['escombros', 499, 2, false],
    ['escombros', 0, 500, true],
    ['escombros', 0, 501, false],
    ['electrodomesticos', 4, 1, true],
    ['electrodomesticos', 5, 1, false],
    ['reciclables', 250, 50, true],
    ['reciclables', 250, 51, false],
  ])('HU-16 CA2 · %s: con %d ya depositado, %d más: aceptado = %s', (tipo, yaDepositado, cantidad, aceptado) => {
    const depositosIniciales = yaDepositado > 0 ? [anterior(tipo, yaDepositado)] : [];
    const { servicio } = preparar({ depositosIniciales });
    const registrar = () => servicio.registrarDeposito(solicitudDeposito({ tipo, cantidad }));

    if (aceptado) {
      expect(registrar().deposito).toHaveProperty('id');
    } else {
      expect(registrar).toThrow(`Se supera el cupo anual de ${tipo}`);
    }
  });

  // entradas inválidas
  test.each([
    ['sin DNI', { dni: undefined }, 'El DNI no es válido'],
    ['con un DNI de 7 cifras', { dni: '1234567Z' }, 'El DNI no es válido'],
    ['con la letra del DNI equivocada', { dni: '12345678A' }, 'El DNI no es válido'],
    ['sin tipo', { tipo: undefined }, 'El tipo de residuo no es válido'],
    ['con la cantidad en texto', { cantidad: 'cien' }, 'La cantidad tiene que ser mayor que 0'],
    ['con cantidad 0', { cantidad: 0 }, 'La cantidad tiene que ser mayor que 0'],
    ['con cantidad negativa', { cantidad: -5 }, 'La cantidad tiene que ser mayor que 0'],
    ['con medio electrodoméstico', { tipo: 'electrodomesticos', cantidad: 1.5 }, 'Los electrodomésticos se cuentan en unidades enteras'],
  ])('HU-16 · rechaza una solicitud %s', (_caso, cambios, motivo) => {
    const { servicio, depositos } = preparar();

    expect(() => servicio.registrarDeposito(solicitudDeposito(cambios))).toThrow(motivo);
    expect(depositos.findAll()).toHaveLength(0);
  });

  test.each([
    ['12345678Z', true],
    ['11111111H', true],
    ['12345678z', false],
    [12345678, false],
  ])('HU-15 CA3 · el DNI %s es válido = %s', (dni, valido) => {
    expect(esDniValido(dni)).toBe(valido);
  });

  // dobles de prueba
  test('HU-16 RN-10 · consulta el padrón con el DNI de la solicitud (mock)', () => {
    const padron = { consultarEmpadronamiento: jest.fn().mockReturnValue(ResultadoPadron.EMPADRONADO) };
    const { servicio } = preparar({ padron });

    servicio.registrarDeposito(solicitudDeposito());

    expect(padron.consultarEmpadronamiento).toHaveBeenCalledWith(EMPADRONADO);
  });

  test('HU-16 · no consulta el padrón si la solicitud no es válida (mock)', () => {
    const padron = { consultarEmpadronamiento: jest.fn() };
    const { servicio } = preparar({ padron });

    expect(() => servicio.registrarDeposito(solicitudDeposito({ cantidad: 0 }))).toThrow();
    expect(padron.consultarEmpadronamiento).not.toHaveBeenCalled();
  });

  test('HU-16 CA2 · el repositorio no guarda nada si se supera el cupo (fake)', () => {
    const depositos = new RepositorioDepositos([anterior('escombros', 450)]);

    const salida = depositos.registrarSiDentroDeCupo(new Deposito({ ...anterior('escombros', 100), fecha: HOY }), 500);

    expect(salida).toEqual({ resultado: ResultadoDeposito.CUPO_SUPERADO, restante: 50 });
    expect(depositos.findAll()).toHaveLength(1);
  });
});
