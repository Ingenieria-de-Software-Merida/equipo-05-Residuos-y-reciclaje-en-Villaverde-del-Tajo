# HU-16 Registrar depósito en el punto limpio

Como operario del punto limpio quiero registrar lo que deja cada vecino para controlar que no pase de su cupo anual.

## Criterios de aceptación

- CA1: si el vecino está empadronado y no pasa del cupo, se guarda el depósito y se le dice cuánto le queda.
- CA2: si con ese depósito pasa del cupo, no se guarda y se le dice cuánto le quedaba.
- CA3: si no está empadronado, no se guarda.

## Cupos (por persona y año natural)

- Escombros: 500 kg
- Electrodomésticos: 5 unidades
- Reciclables: 300 kg
- Aceite y pilas no tienen cupo.

## Endpoint

POST /depositos con { dni, tipo, cantidad, idOperacion }

- 201 si se registra (devuelve el depósito y restante)
- 400 si los datos están mal (DNI, tipo o cantidad)
- 403 si no está empadronado
- 409 si se pasa del cupo o el idOperacion ya estaba registrado

## Diseño

Sigue la secuencia del CU-16 del SDD: ServicioPuntoLimpio.registrarDeposito comprueba los datos con PoliticaCupoAnual.evaluar, mira el padrón (PadronEnMemoria.consultarEmpadronamiento) y luego RepositorioDepositos.registrarSiDentroDeCupo comprueba el cupo y guarda en el mismo paso (ADR-02), así no se cuelan dos depósitos a la vez.

## Pruebas

test/unit/HU-16-registrar-deposito.test.js y test/http/HU-16-registrar-deposito.test.js. Hay pruebas de los tres criterios, particiones, valores límite (499/500/501 kg, 5/6 unidades...), entradas inválidas y un doble del padrón.
