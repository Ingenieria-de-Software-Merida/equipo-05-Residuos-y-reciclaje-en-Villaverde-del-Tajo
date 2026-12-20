const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryRepository } = require('../../src/repositories/InMemoryRepository');
const { RoomBookingRepository } = require('../../src/repositories/RoomBookingRepository');
const { RepositorioDepositos } = require('../../src/repositories/RepositorioDepositos');
const { PadronEnMemoria } = require('../../src/services/PadronEnMemoria');
const { InMemoryNoticeService } = require('../../src/services/InMemoryNoticeService');
const { fixedClock } = require('../../src/clock');

// Pruebas HTTP HU-16 (POST /depositos)

const EMPADRONADO = '12345678Z';

function crearApp(depositosIniciales = []) {
  return createApp({
    rooms: new InMemoryRepository(),
    bookings: new RoomBookingRepository(),
    notices: new InMemoryNoticeService(),
    depositos: new RepositorioDepositos(depositosIniciales),
    padron: new PadronEnMemoria([EMPADRONADO]),
    clock: fixedClock('2026-12-07T10:00:00Z'),
  });
}

function anterior(tipo, cantidad) {
  return {
    dni: EMPADRONADO, tipo, cantidad, fecha: '2026-03-10T10:00:00Z',
  };
}

const cuerpo = { dni: EMPADRONADO, tipo: 'escombros', cantidad: 150 };

describe('HU-16 · POST /depositos', () => {
  test('HU-16 CA1 · responde 201 con el depósito y le quedan 50 kg', async () => {
    const respuesta = await request(crearApp([anterior('escombros', 300)])).post('/depositos').send(cuerpo);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toEqual({
      id: 2,
      dni: EMPADRONADO,
      tipo: 'escombros',
      cantidad: 150,
      unidad: 'kg',
      fecha: '2026-12-07T10:00:00.000Z',
      restante: 50,
    });
  });

  test('HU-16 CA2 · responde 409 si se supera el cupo de escombros', async () => {
    const respuesta = await request(crearApp([anterior('escombros', 450)]))
      .post('/depositos')
      .send({ ...cuerpo, cantidad: 100 });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({ reason: 'Se supera el cupo anual de escombros: le quedan 50 kg' });
  });

  test('HU-16 CA3 · responde 201 con el quinto electrodoméstico y le quedan 0', async () => {
    const respuesta = await request(crearApp([anterior('electrodomesticos', 4)]))
      .post('/depositos')
      .send({ ...cuerpo, tipo: 'electrodomesticos', cantidad: 1 });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({ unidad: 'unidades', restante: 0 });
  });

  test('HU-16 CA3 · responde 409 al sexto electrodoméstico', async () => {
    const respuesta = await request(crearApp([anterior('electrodomesticos', 5)]))
      .post('/depositos')
      .send({ ...cuerpo, tipo: 'electrodomesticos', cantidad: 1 });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({ reason: 'Se supera el cupo anual de electrodomesticos: le quedan 0 unidades' });
  });

  test('HU-16 RN-10 · responde 403 si la persona no está empadronada', async () => {
    const respuesta = await request(crearApp()).post('/depositos').send({ ...cuerpo, dni: '11111111H' });

    expect(respuesta.status).toBe(403);
    expect(respuesta.body).toEqual({ reason: 'La persona no está empadronada' });
  });

  test('HU-16 · responde 400 si el DNI no es válido', async () => {
    const respuesta = await request(crearApp()).post('/depositos').send({ ...cuerpo, dni: '12345678A' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ reason: 'El DNI no es válido' });
  });

  test('HU-16 · responde 400 si la cantidad no es mayor que 0', async () => {
    const respuesta = await request(crearApp()).post('/depositos').send({ ...cuerpo, cantidad: 0 });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ reason: 'La cantidad tiene que ser mayor que 0' });
  });

  test('HU-16 RNF-04 · responde 409 si la operación ya estaba registrada', async () => {
    const app = crearApp();
    await request(app).post('/depositos').send({ ...cuerpo, idOperacion: 'op-77' });

    const respuesta = await request(app).post('/depositos').send({ ...cuerpo, idOperacion: 'op-77' });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({ reason: 'La operación ya estaba registrada' });
  });

  test('HU-16 · responde 400 si el cuerpo no es JSON', async () => {
    const respuesta = await request(crearApp())
      .post('/depositos')
      .set('Content-Type', 'application/json')
      .send('{dni:');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ reason: 'El cuerpo de la petición no es JSON válido' });
  });
});
