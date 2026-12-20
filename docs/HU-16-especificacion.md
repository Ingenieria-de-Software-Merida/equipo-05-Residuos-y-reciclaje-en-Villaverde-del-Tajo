# HU-16 Registrar depósito en el punto limpio

Como gestor del punto limpio, quiero registrar cada depósito comprobando el cupo, para controlar lo que entra y respetar los límites anuales.

## Criterios de aceptación

- CA1: un vecino lleva 300 kg de escombros este año y el cupo es de 500 kg. Deposita 150 kg: se registra y le quedan 50 kg.
- CA2: un vecino lleva 450 kg de escombros e intenta depositar 100 kg: se rechaza el depósito, no se guarda nada y se le dice que le quedan 50 kg.
- CA3: un vecino tiene 4 electrodomésticos depositados y el cupo es de 5. Deposita uno más: se registra y le quedan 0.

Si el vecino no está empadronado no se registra nada (RN-10).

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

Hay dos cosas que no coinciden del todo con el SDD. No he creado la interfaz PoliticaCupo, solo la clase PoliticaCupoAnual, porque de momento solo hay una forma de calcular el cupo. Y el padrón se comprueba en el servicio antes de llamar al repositorio, así si el vecino no está empadronado no se toca nada.

## Pruebas

test/unit/HU-16-registrar-deposito.test.js y test/http/HU-16-registrar-deposito.test.js. Hay pruebas de los tres criterios, particiones, valores límite (499/500/501 kg, 5/6 unidades...), entradas inválidas y un doble del padrón.
