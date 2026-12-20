# HU-14 · Vigilar plazo de avisos graves

Como técnico municipal, quiero que el sistema me alerte si un aviso grave lleva 24 horas sin resolver, para cumplir el plazo. (CU-14, SRS v1.2 §5)

## Criterios de aceptación
- **CA1.** Dado un aviso grave recibido a las 10:00, cuando son las 10:00 del día siguiente y no está resuelto, el sistema alerta al técnico y a la jefatura de servicio.
- **CA2.** Dado un aviso grave resuelto a las 20:00 del mismo día, cuando pasan 24 horas, no se genera ninguna alerta.
- **CA3.** Dado un aviso no grave sin resolver tras 24 horas, no se genera alerta de plazo.

## Reglas
- RN-08: los avisos graves deben atenderse en 24 horas naturales. El plazo vence a las 24 h exactas (a las 23 h 59 min todavía no).
- RN-16: un aviso es grave por su tipo («desbordado» o «roto») o por estar a menos de 100 m de un colegio o centro sanitario. Eso se decide al registrarlo (HU-11), no aquí.
- Cada aviso se alerta una sola vez, aunque el reloj se ejecute varias veces.
- Un aviso resuelto no se alerta.

## Apartados del SDD
2.1 (Aviso, ServicioIncidencias, RepositorioAvisos, ServicioNotificaciones), 2.4 (contratos), 3.2 (integridad), 4.1 (actividad CU-14) y 4.2 (secuencia 3).

## Endpoint
- `POST /incidents/deadline-check` → `200 { "alerted": n }` con el número de alertas registradas (0 si no hay avisos vencidos).
- Cualquier otro método → `404 { "reason": "No existe GET /incidents/deadline-check" }`.
