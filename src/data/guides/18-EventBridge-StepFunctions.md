# Sección 18: EventBridge y Step Functions

## La idea

Las aplicaciones modernas de AWS están orientadas a eventos (event-driven): algo ocurre en alguna parte ("se realizó un pedido", "son las 2 AM", "se creó un ticket en Zendesk") y otra parte debe reaccionar. Dos servicios dominan este espacio, y al examen le encantan ambos.

Imagina una **sala de control ferroviario**. **EventBridge** es el operador de agujas: los trenes (eventos) llegan desde todas las direcciones —servicios de AWS, empresas SaaS externas, tus propias aplicaciones— y el operador lee el manifiesto de cada tren y lo dirige por la vía correcta hacia el destino correcto. **Step Functions** es el jefe de estación con portapapeles: no enruta trenes aleatorios, sino que dirige un *viaje planificado* de principio a fin —"detente aquí, espera allá, si la señal está en rojo toma el ramal, reintenta el cruce tres veces"— y anota cada paso en un libro de bitácora.

Desglosemos la jerga: **EventBridge** (antes **CloudWatch Events**: mismo motor, marca más amplia) es un **bus de eventos (event bus) serverless**: una tubería que recibe eventos JSON estructurados y los compara contra **reglas** para decidir adónde van. **Step Functions** es un **orquestador de flujos de trabajo (workflow orchestrator)**: defines una **máquina de estados (state machine)** (un diagrama de flujo en JSON) que coordina funciones AWS Lambda y otros servicios paso a paso.

## EventBridge: el enrutador de eventos de AWS

El flujo siempre sigue la misma estructura de tres partes:

```
 SOURCES                    BUS + RULES                 TARGETS
┌──────────────┐          ┌──────────────┐          ┌──────────────┐
│ AWS services │──event──▶│  Event bus   │──match──▶│ Lambda       │
│ SaaS partners│          │  Rule: does  │          │ SQS / SNS    │
│ (Zendesk,    │          │  the event   │          │ Step Functions│
│  Datadog...) │          │  pattern     │          │ Kinesis      │
│ Custom apps  │          │  match?      │          │ ...20+ more  │
└──────────────┘          └──────────────┘          └──────────────┘
```

- **Fuentes (Sources)**: casi todos los servicios de AWS emiten eventos ("el estado de la instancia EC2 cambió a detenido"), los **socios SaaS** como Zendesk, Datadog, Auth0 y Shopify entregan eventos directamente en un **partner event bus**, y tus propias aplicaciones pueden enviar eventos personalizados mediante `PutEvents`.
- **Reglas (Rules)** realizan **filtrado basado en contenido**: coinciden con **cualquier campo** del JSON del evento —origen, tipo de detalle o profundamente dentro de la carga útil (patrones al estilo "solo pedidos donde `amount > 1000`"). Este filtrado rico es la jugada distintiva de EventBridge.
- **Destinos (Targets)**: AWS Lambda, SQS, SNS, Step Functions, Kinesis, ECS tasks, otro bus de eventos... una sola regla puede enviar a múltiples destinos.

Funcionalidades adicionales que el examen evalúa:

- **Reglas programadas (scheduled rules) = cron serverless.** "Ejecutar una función Lambda cada noche a las 2 AM" → programación de EventBridge (expresión cron o rate) → AWS Lambda. **Nada de una instancia EC2 ejecutando crontab**: esa es la respuesta incorrecta siempre.
- **Archive + replay**: graba los eventos de un bus y luego **reprodúcelos (replay)** más tarde: perfecto para reprocesar tras corregir un error.
- **Schema registry**: EventBridge descubre estructuras de eventos y genera enlaces de código (code bindings), para que los desarrolladores sepan qué campos esperar.
- **Buses de eventos entre cuentas (cross-account event buses)**: envía eventos del bus de la cuenta A al bus de la cuenta B: el patrón estándar para centralizar eventos en una organización multicuenta.

**LA trampa: EventBridge vs SNS.** Ambos "envían eventos a destinos", por lo que el examen intenta confundirte. **EventBridge** = **filtrado rico por contenido, enrutamiento de eventos de servicios de AWS y SaaS, programación horaria, archivo/reproducción**. **SNS** = **push fan-out masivo** (millones de suscriptores, push móvil, SMS, correo electrónico). "Enrutar eventos de un proveedor SaaS" o "filtrar según el contenido del evento" → EventBridge. "Distribuir un mensaje en fan-out a una enorme cantidad de suscriptores" → SNS.

## Step Functions: el orquestador de flujos de trabajo

Una **máquina de estados (state machine)** es tu diagrama de flujo; cada recuadro es un **estado (state)**:

| Estado | Qué hace | Señal en el examen |
|---|---|---|
| **Task** | Realiza trabajo (invocar Lambda, ECS, DynamoDB, etc.) | el paso trabajador |
| **Choice** | Bifurcación if/else | "camino distinto según el resultado" |
| **Wait** | Pausa durante un tiempo o hasta una marca de tiempo | "esperar 3 días y luego..." |
| **Parallel** | Ejecuta ramas al mismo tiempo | "simultáneamente" |
| **Map** | Bucle for-each sobre un arreglo de elementos | "procesar cada elemento de una lista" |
| **Retry/Catch** | **Reintentos con backoff exponencial integrados** | "reintentar con backoff **sin código personalizado**" |

Esa última fila es oro puro: *"reintentar pasos fallidos con backoff exponencial sin escribir código personalizado de reintentos"* → **Step Functions**, punto final.

**LA trampa: encadenamiento de Lambdas (Lambda-chaining).** El escenario: un proceso multipaso donde Lambda A llama a Lambda B que llama a Lambda C, y resulta frágil, o todo el proceso requiere **más de 15 minutos** (el límite estricto de Lambda), o el negocio necesita **manejo de errores y una auditoría de cada paso**. La respuesta **nunca** es "Lambdas llamando a Lambdas": es **Step Functions orquestando las funciones Lambda**. Obtienes flujo de trabajo visual, reintentos por paso e historial completo de ejecución gratis.

**Flujos de trabajo Standard vs Express** — memoriza esta tabla:

| | **Standard** | **Express** |
|---|---|---|
| Duración máxima | **1 AÑO** | **5 minutos** |
| Precios | por **transición de estado** | por ejecución/duración (más barato en alto volumen) |
| Historial de ejecución | **historial de auditoría** completo en la consola | solo en CloudWatch Logs |
| Caso ideal | larga duración, **aprobación humana**, fuerte auditoría | **alto volumen, corta duración** (ingesta de IoT, streaming) |

"El flujo incluye un **paso de aprobación humana**" o "se ejecuta durante días" → **Standard**. "**Cientos de miles de eventos cortos de IoT** por segundo, sensible al costo" → **Express**.

## Patrones de preguntas

> *"Ejecutar una función Lambda de limpieza cada noche a las 2 AM sin administrar servidores."* → **Regla programada de EventBridge → AWS Lambda** (cron serverless, sin crontab en EC2).

> *"Ingerir eventos de Zendesk/Datadog en AWS y enrutarlos hacia AWS Lambda."* → **Partner event bus de EventBridge** (la integración con SaaS es territorio exclusivo de EventBridge).

> *"Un flujo de pedidos requiere reintentos, manejo de errores y un paso de aprobación manual que puede tardar días."* → **Step Functions Standard** (hasta 1 año + intervención humana).

> *"Un pipeline de datos multipaso con funciones Lambda supera los 15 minutos de principio a fin."* → **Step Functions** (orquestar, no encadenar: el límite de 15 min de Lambda es por función, el flujo de trabajo puede durar mucho más).

> *"Procesar cada elemento en un arreglo de registros como un paso separado."* → **Estado Map** (for-each integrado).

> *"Se necesita un rastro de auditoría que muestre la entrada/salida de cada paso en cada ejecución."* → Historial de ejecución de **Step Functions Standard**.

> *"Enrutar únicamente los eventos en los que un campo JSON específico coincide con un valor hacia distintos destinos."* → **Regla de EventBridge con filtrado basado en contenido**.

> *"Millones de ejecuciones de flujo de trabajo de corta duración y alta frecuencia al menor costo."* → **Step Functions Express**.

> *"Reprocesar los eventos de la semana pasada después de corregir un error."* → **Archive + replay de EventBridge**.

> *"Reintentar un paso fallido con backoff exponencial, sin código personalizado de reintentos."* → **Retry de Step Functions** (integrado en la definición del estado).

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Cron serverless / "trabajo nocturno" | Regla programada de EventBridge |
| Eventos de SaaS (Zendesk, Datadog) | Partner event bus de EventBridge |
| Filtrado de eventos por contenido | Regla de EventBridge |
| Reproducir eventos pasados | Archive + replay de EventBridge |
| Enrutamiento de eventos entre cuentas | Cross-account event bus de EventBridge |
| Push fan-out masivo / SMS / móvil | SNS (no EventBridge) |
| Flujo multipaso, reintentos, auditoría | Step Functions |
| Flujo de trabajo > 15 min | Step Functions (no cadena de Lambdas) |
| Aprobación humana / hasta 1 año | Flujo Standard |
| IoT corto de alto volumen / < 5 min | Flujo Express |
| For-each sobre elementos | Estado Map |
| Lógica de bifurcación | Estado Choice |
| Reintentos con backoff, sin código | Retry integrado |

EventBridge decide *qué* trabajo debe ocurrir cuando llega un evento; Step Functions se asegura de que el trabajo multipaso *termine correctamente* — y a continuación conocemos los servicios que vigilan todo lo demás: CloudWatch, CloudTrail y AWS Config.
