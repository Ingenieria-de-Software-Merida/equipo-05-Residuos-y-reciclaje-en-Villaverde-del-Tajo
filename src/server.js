const data = require('../data/preloaded.json');
const { createApp } = require('./app');
const { systemClock } = require('./clock');
const { InMemoryRepository } = require('./repositories/InMemoryRepository');
const { IncidentRepository } = require('./repositories/IncidentRepository');
const { InMemoryNotificationService } = require('./services/InMemoryNotificationService');
const { IncidentDeadlineService } = require('./services/IncidentDeadlineService');
// Tutorial HU-12: estas dos líneas se borran antes de la v1.0.0.
const { RoomBookingRepository } = require('./repositories/RoomBookingRepository');
const { InMemoryNoticeService } = require('./services/InMemoryNoticeService');
// HU-16
const { RepositorioDepositos } = require('./repositories/RepositorioDepositos');
const { PadronEnMemoria } = require('./services/PadronEnMemoria');
// HU-06
const { Container } = require('./domain/Container');
const { Truck } = require('./domain/Truck');

const PORT = process.env.PORT || 3000;

// Aquí se crean los repositorios en memoria con los datos precargados, el reloj real
// y las implementaciones falsas de los servicios externos.
// HU-14: avisos con los datos precargados y notificaciones falsas.
const incidents = new IncidentRepository(data.incidents);
const notifications = new InMemoryNotificationService();

const app = createApp({
  // Tutorial HU-12: rooms, bookings y notices se borran antes de la v1.0.0.
  rooms: new InMemoryRepository(data.rooms),
  bookings: new RoomBookingRepository(data.bookings),
  notices: new InMemoryNoticeService(),
  incidents,
  notifications,
  // HU-16
  depositos: new RepositorioDepositos(data.depositos),
  padron: new PadronEnMemoria(data.padron),
    // HU-06
  containers: new InMemoryRepository(data.containers.map((c) => new Container(c))),
  trucks: new InMemoryRepository(data.trucks.map((t) => new Truck(t))),
  clock: systemClock,
});

// HU-14: el Reloj del sistema vigila el plazo de los avisos graves cada 10 minutos (SDD 4.1).
const incidentDeadlineService = new IncidentDeadlineService({
  incidents, notifications, clock: systemClock,
});
setInterval(() => {
  const alerted = incidentDeadlineService.watchDeadlines();
  if (alerted > 0) {
    console.log(`HU-14: ${alerted} aviso(s) grave(s) con el plazo de 24 h vencido`);
  }
}, 10 * 60 * 1000);

app.listen(PORT, () => {
  console.log(`Backend en marcha en http://localhost:${PORT}`);
});
