# Residuos y reciclaje en Villaverde del Tajo · MVP

Backend del sistema de gestión de residuos y reciclaje del Ayuntamiento de Villaverde del Tajo; este MVP construye la ruta de mañana por nivel de llenado (HU-06), el plazo de los avisos graves (HU-14) y el registro de depósitos con cupo (HU-16).

Equipo o estudiante: Equipo 5: Ángel Luis Rodríguez Conejo, Manuel Pedro García y David Romero Rodríguez · Ingeniería del Software · Centro Universitario de Mérida · Curso 2026–2027


1. **Quitar el tutorial**, con una pull request:

   ```text
   git rm src/domain/Interval.js src/domain/RoomBooking.js src/services/GeneralBookingPolicy.js src/services/RoomBookingService.js src/services/InMemoryNoticeService.js src/repositories/RoomBookingRepository.js src/http/roomBookingRoutes.js test/unit/HU-12-book-room.test.js test/http/HU-12-book-room.test.js
   ```

   Quitad también las líneas marcadas «Tutorial HU-12» en `src/app.js` y `src/server.js`, con su comentario, y las colecciones `rooms` y `bookings` de `data/preloaded.json`. Si vuestro dominio usa una de estas clases, como `Interval`, se queda, con sus pruebas en el fichero de vuestra historia. `git grep -n "HU-12" -- src test data` no tiene que encontrar nada, y `npm test`, terminar en verde.
2. **Cerrar el README y el tablero**, con la última pull request: el README sin este recuadro ni los apartados A a D y sin ningún texto entre `< >`, todas las tarjetas del MVP en Hecho y la captura `docs/tablero/04-v1.0.0.png`.
3. **Etiquetar y entregar.** Con `main` actualizada y en verde, `git tag v1.0.0` y `git push origin v1.0.0`. La URL del repositorio, en el Campus Virtual. Si antes del plazo hay que cambiar algo, el cambio entra por pull request y la etiqueta se vuelve a poner: `git tag -d v1.0.0`, `git push origin --delete v1.0.0` y otra vez las dos órdenes anteriores.

## 1. Qué hace

### HU-16 · Registrar depósitos comprobando el cupo

Como gestor del punto limpio, quiero registrar cada depósito comprobando el cupo, para controlar lo que entra y respetar los límites anuales.

- **CA1.** Un vecino lleva 300 kg de escombros este año y el cupo es de 500 kg. Deposita 150 kg: se registra y le quedan 50 kg.
- **CA2.** Un vecino lleva 450 kg de escombros e intenta depositar 100 kg: se rechaza el depósito, no se guarda nada y se le dice que le quedan 50 kg.
- **CA3.** Un vecino tiene 4 electrodomésticos depositados y el cupo es de 5. Deposita uno más: se registra y le quedan 0.

Si el vecino no está empadronado no se registra nada (RN-10). La especificación completa está en `docs/HU-16-especificacion.md`.

### HU-14 · Alertar si un aviso grave lleva 24 horas sin resolver

Como técnico municipal, quiero que el sistema me alerte si un aviso grave lleva 24 horas sin resolver, para cumplir el plazo.

- **CA1.** Dado un aviso grave recibido a las 10:00, cuando son las 10:00 del día siguiente y no está resuelto, el sistema alerta al técnico y a la jefatura de servicio.
- **CA2.** Dado un aviso grave resuelto a las 20:00 del mismo día, cuando pasan 24 horas, no se genera ninguna alerta.
- **CA3.** Dado un aviso no grave sin resolver tras 24 horas, no se genera alerta de plazo.

El plazo vence a las 24 horas exactas de recibir el aviso (a las 23 h 59 min todavía no). Cada aviso se alerta una sola vez, aunque el reloj se ejecute varias veces. La especificación completa está en `docs/HU-14-especificacion.md`.

### HU-06 · Los contenedores al 80 % o más entran en la ruta de mañana

Como técnico municipal, quiero que los contenedores con un 80 % o más entren en la ruta de mañana, para evitar que se desborden.

- **CA1.** Un contenedor de envases con un nivel del 80 %: al preparar la ruta de mañana figura en la ruta del camión de envases.
- **CA2.** Un contenedor con un nivel del 79 %: al preparar la ruta de mañana no se añade por nivel.
- **CA3.** Un contenedor sin sensor: al preparar la ruta de mañana se incluye en su frecuencia fija semanal.

El 80 % exacto entra y el 79 % no (RN-05). Un camión solo recoge contenedores de su tipo (RN-01). La especificación completa está en `docs/HU-06-especificacion.md`.

## 2. Endpoints

### `POST /depositos` · HU-16

Petición aceptada (CA1, con los datos precargados el vecino 12345678Z ya lleva 300 kg de escombros):

```http
POST /depositos
Content-Type: application/json

{ "dni": "12345678Z", "tipo": "escombros", "cantidad": 150, "idOperacion": "op-0100" }
```

Respuesta: `201`

```json
{ "id": 4, "dni": "12345678Z", "tipo": "escombros", "cantidad": 150, "unidad": "kg", "fecha": "2026-12-19T10:00:00.000Z", "idOperacion": "op-0100", "restante": 50 }
```

Petición rechazada (CA2, el vecino 11111111H ya lleva 450 kg de escombros):

```http
POST /depositos
Content-Type: application/json

{ "dni": "11111111H", "tipo": "escombros", "cantidad": 100, "idOperacion": "op-0101" }
```

Respuesta: `409`

```json
{ "reason": "Se supera el cupo anual de escombros: le quedan 50 kg" }
```

Otros rechazos: `403` si el DNI no está en el padrón (RN-10), `400` si el DNI, el tipo o la cantidad no son válidos, y `409` si el `idOperacion` ya estaba registrado.

### `POST /incidents/deadline-check` · HU-14

Lo dispara el Reloj del sistema cada 10 minutos (también se puede llamar a mano). No lleva cuerpo.

Petición aceptada (CA1), con el aviso 1 de los datos precargados:

```http
POST /incidents/deadline-check
```

Respuesta: `200`

```json
{ "alerted": 1 }
```

Petición sin avisos vencidos (CA2 y CA3: el grave resuelto y el no grave no alertan, y el aviso 1 ya se alertó):

```http
POST /incidents/deadline-check
```

Respuesta: `200`

```json
{ "alerted": 0 }
```

Esta operación no rechaza peticiones por un criterio del SRS: la decide el reloj, no una persona, y cuando no hay nada que alertar responde con `alerted: 0`. Un método que no existe, como `GET`, se rechaza así:

```http
GET /incidents/deadline-check
```

Respuesta: `404`

```json
{ "reason": "No existe GET /incidents/deadline-check" }
```
### `POST /routes/tomorrow-proposal` · HU-06

Propone la ruta de mañana. No lleva cuerpo.

Petición aceptada (CA1, con los datos precargados el contenedor 1 de envases está al 80 %):

```http
POST /routes/tomorrow-proposal
```

Respuesta: `200`

```json
{ "date": "2026-12-22", "routes": [ { "type": "envases", "truckId": 1, "containers": [ { "id": 1, "level": 80, "reason": "NIVEL" } ] }, { "type": "resto", "truckId": 3, "containers": [ { "id": 3, "level": null, "reason": "FRECUENCIA_SEMANAL" } ] } ] }
```

El contenedor 2 (papel, 79 %) no aparece (CA2). El contenedor 3 (resto, sin sensor) aparece con `"reason": "FRECUENCIA_SEMANAL"` (CA3), porque en los datos precargados se recoge a diario. El valor de `date` es siempre el día siguiente al de la petición.

Esta operación no rechaza peticiones por un criterio del SRS: si ningún contenedor entra, responde `200` con `"routes": []`. Un método que no existe, como `GET`, se rechaza así:

```http
GET /routes/tomorrow-proposal
```

Respuesta: `404`

```json
{ "reason": "No existe GET /routes/tomorrow-proposal" }
```

## 3. Construir y probar

Requisitos: Node.js 22, que trae npm (<https://nodejs.org/en/download>), y Git.

| Paso | Orden |
|---|---|
| Instalar las dependencias | `npm install` |
| Ejecutar todas las pruebas (unitarias y HTTP) | `npm test` |
| Arrancar el backend | `npm start` · http://localhost:3000 |

Estructura del código:

| Carpeta | Capa | Apartado del SDD |
|---|---|---|
| `src/http/` | Rutas de Express: reciben la petición, llaman al servicio y responden | 5.3 |
| `src/services/` | Reglas de negocio de cada historia | 2.4 |
| `src/domain/` | Clases del dominio y sus estados | 2.2 |
| `src/repositories/` | Datos en memoria (`InMemoryRepository`) | 3 |
| `data/preloaded.json` | Datos con los que arranca el backend | 3 |
| `test/unit/` · `test/http/` | Pruebas con Jest y con Supertest | — |

## 4. Pruebas

| Prueba | Tipo | Criterio que comprueba |
|---|---|---|
| `HU-16 CA1 · con 300 kg de escombros, deposita 150 kg y le quedan 50 kg` | Unitaria | HU-16 CA1 |
| `HU-16 CA1 · responde 201 con el depósito y le quedan 50 kg` | HTTP | HU-16 CA1 |
| `HU-16 CA2 · con 450 kg de escombros, rechaza depositar 100 kg más` | Unitaria | HU-16 CA2 |
| `HU-16 CA2 · el repositorio no guarda nada si se supera el cupo (fake)` | Unitaria | HU-16 CA2 |
| `HU-16 CA2 · responde 409 si se supera el cupo de escombros` | HTTP | HU-16 CA2 |
| `HU-16 CA3 · con 4 electrodomésticos y un cupo de 5, registra uno más y le quedan 0` | Unitaria | HU-16 CA3 |
| `HU-16 CA3 · responde 201 con el quinto electrodoméstico y le quedan 0` | HTTP | HU-16 CA3 |
| `HU-16 CA3 · responde 409 al sexto electrodoméstico` | HTTP | HU-16 CA3 |
| `HU-16 RN-10 · rechaza a una persona no empadronada` | Unitaria | HU-16 RN-10 |
| `HU-16 RN-10 · responde 403 si la persona no está empadronada` | HTTP | HU-16 RN-10 |
| `HU-14 CA1 · alerta al técnico y a la jefatura de un grave sin resolver a las 24 h` | Unitaria | HU-14 CA1 |
| `HU-14 CA2 · no alerta de un grave que se resolvió a las 20:00 del mismo día` | Unitaria | HU-14 CA2 |
| `HU-14 CA3 · no alerta de un aviso no grave sin resolver tras 24 h` | Unitaria | HU-14 CA3 |
| `HU-14 RN-08 · con 24 h exactas desde la recepción: 1 alerta(s)` | Unitaria | HU-14 CA1 (valor límite) |
| `HU-14 RN-08 · con 23 h 59 min desde la recepción: 0 alerta(s)` | Unitaria | HU-14 CA1 (valor límite) |
| `HU-14 · el reloj se ejecuta dos veces y el aviso se alerta una sola vez` | Unitaria | HU-14 CA1 |
| `HU-14 CA1 · 200 con una alerta si un grave lleva 24 h sin resolver` | HTTP | HU-14 CA1 |
| `HU-14 CA2 · 200 sin alertas si el grave está resuelto` | HTTP | HU-14 CA2 |
| `HU-14 CA3 · 200 sin alertas si el aviso no es grave` | HTTP | HU-14 CA3 |
| `HU-14 RN-08 · 200 sin alertas a las 23 h 59 min de recibido` | HTTP | HU-14 CA1 (valor límite) |
| `HU-14 · GET no existe: 404 con su motivo` | HTTP | HU-14 (método no permitido) |
| `HU-06 CA1 · un contenedor de envases al 80 % figura en la ruta del camión de envases` | Unitaria | HU-06 CA1 |
| `HU-06 CA1 · 200 con el contenedor al 80 % en la ruta del camión de envases` | HTTP | HU-06 CA1 |
| `HU-06 CA2 · un contenedor al 79 % no se añade por nivel` | Unitaria | HU-06 CA2 |
| `HU-06 CA2 · 200 sin rutas si el contenedor está al 79 %` | HTTP | HU-06 CA2 |
| `HU-06 CA3 · un contenedor sin sensor se incluye en su día de frecuencia fija` | Unitaria | HU-06 CA3 |
| `HU-06 CA3 · un contenedor sin sensor no se incluye otro día de la semana` | Unitaria | HU-06 CA3 |
| `HU-06 CA3 · 200 con el contenedor sin sensor por su frecuencia fija semanal` | HTTP | HU-06 CA3 |
| `HU-06 RN-05 · con un nivel del 80 %: 1 contenedor(es) en la ruta` | Unitaria | HU-06 CA1 (valor límite) |
| `HU-06 RN-05 · con un nivel del 79 %: 0 contenedor(es) en la ruta` | Unitaria | HU-06 CA2 (valor límite) |
| `HU-06 RN-01 · cada contenedor va al camión de su tipo` | Unitaria | HU-06 CA1 |
| `HU-06 RN-01 · sin camión del tipo, la ruta queda sin camión asignado` | Unitaria | HU-06 CA1 |
| `HU-06 RN-01 · un camión averiado no se asigna` | Unitaria | HU-06 CA1 |
| `HU-06 · GET no existe: 404 con su motivo` | HTTP | HU-06 (método no permitido) |

## 5. Evidencias de CI
- 
Ejecución correcta: https://github.com/Ingenieria-de-Software-Merida/equipo-05-Residuos-y-reciclaje-en-Villaverde-del-Tajo/actions/runs/50642593453 (main después de fusionar la HU-16)
- 
Ejecución roja que impidió fusionar: https://github.com/Ingenieria-de-Software-Merida/equipo-05-Residuos-y-reciclaje-en-Villaverde-del-Tajo/actions/runs/50470566004 · https://github.com/Ingenieria-de-Software-Merida/equipo-05-Residuos-y-reciclaje-en-Villaverde-del-Tajo/pull/34 (el primer commit de la HU-16 solo traía las pruebas)
- 
Corrección en verde: https://github.com/Ingenieria-de-Software-Merida/equipo-05-Residuos-y-reciclaje-en-Villaverde-del-Tajo/actions/runs/50470645068 (el commit con el código)
- 
Versión entregada: https://github.com/Ingenieria-de-Software-Merida/equipo-05-Residuos-y-reciclaje-en-Villaverde-del-Tajo/tree/v1.0.0


## 6. Datos precargados

| Colección | Qué contiene | Historia que lo usa |
|---|---|---|
| `<colección>` | <por ejemplo, 3 salas y 2 reservas activas del grupo G1> | HU-xx |
| `padron` | 3 DNI empadronados: 12345678Z, 11111111H y 22222222J. Con un DNI que no esté aquí sale el 403 (RN-10) | HU-16 |
| `depositos` | 3 depósitos de este año: 12345678Z lleva 300 kg de escombros (sirve para la petición aceptada, CA1), 11111111H lleva 450 kg de escombros (petición rechazada, CA2) y 4 electrodomésticos (CA3). 22222222J no tiene ninguno | HU-16 |
| `incidents` | 3 avisos recibidos el 17/12/2026: el 1, grave («desbordado») sin resolver y con el plazo ya vencido; el 2, grave («roto») ya resuelto; el 3, no grave («sucio»). Con `npm start`, la primera petición `POST /incidents/deadline-check` responde `{ "alerted": 1 }` (solo el aviso 1) y las siguientes `{ "alerted": 0 }`. | HU-14 |
| `containers` | 3 contenedores: el 1 de envases al 80 % (petición aceptada, CA1), el 2 de papel al 79 % (no entra, CA2) y el 3 de resto sin sensor, con recogida todos los días (CA3) | HU-06 |
| `trucks` | 3 camiones, uno de envases, uno de papel y uno de resto, ninguno averiado | HU-06 |
