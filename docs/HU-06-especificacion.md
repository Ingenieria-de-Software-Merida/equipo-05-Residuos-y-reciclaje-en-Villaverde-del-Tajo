# HU-06 · Los contenedores al 80 % o más entran en la ruta de mañana

**Caso de uso:** CU-06 · Ajustar ruta del día · **Prioridad:** MVP · **Responsable:** DavidRR08

Como técnico municipal, quiero que los contenedores con un 80 % o más entren en la ruta de mañana, para evitar que se desborden.

## Criterios de aceptación

| CA | Dado | Cuando | Entonces |
|---|---|---|---|
| CA1 | Un contenedor de envases con un nivel del 80 % | Preparo la ruta de mañana | Figura en la ruta del camión de envases |
| CA2 | Un contenedor con un nivel del 79 % | Preparo la ruta de mañana | No se añade por nivel |
| CA3 | Un contenedor sin sensor | Preparo la ruta de mañana | Se incluye en su frecuencia fija semanal (P-07) |

## Reglas de negocio

- **RN-05** · Un contenedor con un nivel igual o superior al 80 % entra en la ruta del día siguiente (el 80 % entra, el 79 % no).
- **RN-01** · Un camión solo recoge contenedores de su tipo. Un camión averiado no se asigna.

Requisitos: RF-05, RF-06, RF-25. Acta E-01: P-07 (sin sensor: frecuencia fija semanal), P-12 (orgánico y resto a diario; envases y papel 2/semana; vidrio 1/semana) y P-13 (el sistema propone y el técnico confirma).

## Apartados del SDD

| Apartado | Qué se usa |
|---|---|
| 2.1 Tarjetas CRC | `Contenedor` (decir si necesita recogida ≥ 80 %), `Camion` (decir si admite un contenedor de su tipo), `ServicioRutas` (proponer la ruta del día con los contenedores ≥ 80 %) |
| 2.2 Clases de diseño | Figura 1 (dominio de la recogida) y Figura 4 (aplicación de rutas) |
| 5.3 Componentes | Módulo `Recogida` |

Correspondencia código ↔ SDD: `Container` → Contenedor · `Truck` → Camion · `RouteProposalService.proposeForTomorrow` → ServicioRutas.proponerRutaDelDia.

## Decisiones de este MVP

- «Mañana» es el día siguiente a la fecha del reloj del sistema (`clock.now()` + 1 día, en UTC).
- La frecuencia fija de un contenedor sin sensor se guarda en el propio contenedor como días de la semana (`collectionDays`, 0 = domingo … 6 = sábado). El SRS fija cuántas veces por semana pero no qué días; los días son datos precargados.
- La operación **propone**; no guarda ni confirma la ruta (la confirmación del técnico, el aviso de capacidad y la ruta urgente son otras historias).
- Si no hay camión libre del tipo, la ruta se devuelve con `truckId: null` (P-13 no fija qué hacer; es un valor provisional).
- Quedan fuera: ruta urgente ≥ 95 % (HU-07), capacidad del camión (HU-05), sensores averiados (HU-09).

## Endpoint

`POST /routes/tomorrow-proposal` (sin cuerpo) → `200`

```json
{ "date": "2026-12-22", "routes": [ { "type": "envases", "truckId": 1, "containers": [ { "id": 1, "level": 80, "reason": "NIVEL" } ] } ] }
```

`reason` es `NIVEL` (RN-05) o `FRECUENCIA_SEMANAL` (contenedor sin sensor). Cualquier otro método → `404 { "reason": "No existe GET /routes/tomorrow-proposal" }`.
