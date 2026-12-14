# Sección 17: SQS, SNS y Kinesis — el bloque de mensajería

## La idea

Esta sección es una de las **mayores fuentes de preguntas** del examen, así que construyámosla desde cero.

Imagina que tu capa web llama **directamente** a tu procesador de pedidos:

```
[Web server] --(sync call)--> [Order processor]
```

Tres maneras en las que esto te perjudica:
1. **El ícono de carga**: el procesador está lento → el cliente se queda mirando una rueda girando.
2. **Pedidos perdidos**: el procesador se cae a mitad de la llamada → el pedido se evapora.
3. **Saturación**: pico de Black Friday → el procesador recibe 100 veces más tráfico y colapsa.

Ahora coloca un **búfer** en medio:

```
[Web server] --> [ QUEUE:  msg | msg | msg ] --> [Order processor]
   (instant "OK!")    (holds everything)        (works at its own pace)
```

Un solo búfer resuelve los tres problemas: la capa web responde al instante, los mensajes sobreviven a caídas porque reposan seguros en la cola, y los picos simplemente alargan la cola en lugar de matar al trabajador. Esto es **desacoplamiento (decoupling)**, y la analogía vívida para toda la sección es: SQS es un **buzón de correo** (las cartas esperan hasta que las recoges), SNS es un **megáfono** (todos los que estén al alcance lo escuchan *ahora* y luego desaparece), y Kinesis es un **río** (muchas personas pueden pararse en la orilla leyendo la misma agua, y puedes volver río arriba para releerla).

## SQS — el buzón de correo (cola, PULL, un mensaje → UN trabajador)

**SQS (Simple Queue Service)**: los productores depositan mensajes; los consumidores los **extraen (pull)**. Cada mensaje es procesado por **exactamente un trabajador**: una vez que alguien saca la carta del buzón, es suya.

**Visibility timeout** — la mecánica que al examen le encanta:
- Cuando un trabajador lee un mensaje, este queda **oculto, no eliminado** (por defecto **30 segundos**).
- El trabajador termina → lo elimina explícitamente. El trabajador **se cae** → el timeout expira → el mensaje **reaparece** para otro trabajador. Ese es tu reintento integrado.
- **LA trampa: "los mensajes se están procesando dos veces."** Causa: el procesamiento tarda más que el visibility timeout, por lo que el mensaje reaparece mientras el trabajador #1 sigue procesándolo. Solución: **aumentar el visibility timeout.**

Más datos de SQS:
- **DLQ (Dead-Letter Queue)**: un "mensaje envenenado" (poison message) que falla repetidamente se mueve a una cola lateral tras **MaxReceiveCount** intentos: te permite inspeccionar fallos sin obstruir la cola principal.
- **Long polling** (hasta **20 segundos**): el consumidor espera a que lleguen mensajes en lugar de bombardear con solicitudes de sondeo vacías. "Reducir costos / respuestas vacías del polling" → **long polling**.
- **Tamaño máximo de mensaje: 256 KB.** Cargas útiles mayores → **almacenar en Amazon S3 y enviar un puntero** en el mensaje.
- **Retención: 4 días por defecto, 14 días máximo.** No es una base de datos: recoge tu correo.
- **Standard vs FIFO**:

| | Standard | FIFO |
|---|---|---|
| Rendimiento (throughput) | **Ilimitado** | **300 msg/s** (3,000 con batching) |
| Entrega | **Al menos una vez (at-least-once)** (duplicados posibles) | **Exactamente una vez (exactly-once)** |
| Orden | Mejor esfuerzo (best-effort) | **Orden estricto** |
| Disparador | Opción predeterminada | "El orden importa" / "sin duplicados" |

- Patrón clásico: **Auto Scaling Group de trabajadores escalando según la profundidad de la cola** (métrica de CloudWatch `ApproximateNumberOfMessagesVisible`): la cola se alarga y se lanzan más trabajadores.

## SNS — el megáfono (PUSH, uno → MUCHOS)

**SNS (Simple Notification Service)**: publica un mensaje en un **topic**, y SNS lo **empuja (push)** simultáneamente a TODOS los **suscriptores**: **AWS Lambda, SQS, endpoints HTTP, correo electrónico, SMS, notificaciones push móviles**.

Naturaleza crítica: **SNS no almacena nada.** Es un **megáfono, no un buzón**: si un suscriptor está caído en el momento del anuncio, ese suscriptor pierde el mensaje. El **filtrado de mensajes (message filtering)** permite que cada suscriptor reciba solo los mensajes que coincidan con una política (p. ej., facturación recibe únicamente `order_type: refund`).

**EL patrón fan-out** — el favorito del examen:

```
                        +--> [SQS: analytics queue] --> analytics workers
[Order service] --> [SNS topic]
                        +--> [SQS: fulfillment queue] --> fulfillment workers
                        +--> [SQS: fraud queue]      --> fraud checker
```

SNS → **múltiples colas SQS**. ¿Por qué no SNS solo? **Durabilidad**: si el servicio de fraude cae durante una hora, su **cola retiene los mensajes** hasta que se recupere. Regla general: **nunca uses SNS solo cuando la confiabilidad importa: haz fan-out hacia SQS.**

## Kinesis Data Streams — el río

**Streaming en tiempo real** con dos superpoderes de los que SQS simplemente carece:
1. **MÚLTIPLES consumidores leen los MISMOS datos** (en SQS, un trabajador toma el mensaje y desaparece; en el río, todos en la orilla ven la misma agua).
2. **REPLAY (reproducción)**: los datos se retienen (**24 horas por defecto, hasta 365 días**): puedes retroceder y reprocesar.

Unidad de capacidad = el **shard**: **1 MB/s de entrada, 2 MB/s de salida**, y el **orden se garantiza por shard** (la partition key decide el shard). Más rendimiento = más shards.

Los golpes definitivos de Kinesis frente a SQS: **"reprocesar los datos de ayer"** o **"dos aplicaciones deben leer el mismo stream"** → Kinesis Data Streams, nunca SQS.

## Kinesis Data Firehose — el camión de reparto

Streams es un río; **Kinesis Data Firehose** es un camión de reparto con horario: **casi en tiempo real (búfer de ~60 segundos)**, **CERO código, totalmente administrado**, y entrega a destinos fijos: **Amazon S3, Redshift, OpenSearch, Splunk** (más una **transformación opcional con AWS Lambda** en ruta).

Frase disparadora: **"transmitir datos en streaming hacia S3 con el MENOR esfuerzo operativo / sin código"** → **Kinesis Data Firehose**. Si la solución necesita consumidores personalizados o replay → Kinesis Data Streams.

## Amazon MQ — el broker para lift-and-shift

¿Una aplicación on-premises existente que habla **protocolos abiertos de broker — MQTT, AMQP, JMS, STOMP** (RabbitMQ / ActiveMQ)? Reescribirla para SQS/SNS requiere trabajo. **Amazon MQ** = RabbitMQ/ActiveMQ administrado, para que hagas **lift-and-shift sin cambios de código**. Nombres de protocolos en la pregunta = Amazon MQ.

## Tabla de decisión de cinco opciones

| Servicio | Modelo | Consumidores | Almacenamiento/Replay | Elegir cuando |
|---|---|---|---|---|
| **SQS** | Cola, PULL | UNO por mensaje | 4–14 días, sin replay tras eliminar | Desacoplar, amortiguar picos, distribuir trabajo |
| **SNS** | Pub/Sub, PUSH | MUCHOS, todos a la vez | **Ninguno** | Notificar a muchos sistemas al instante (fan-out hacia SQS para durabilidad) |
| **Kinesis Data Streams** | Stream (río) | MUCHOS leen los MISMOS datos | 24 h–365 d, **reproducible (replayable)** | Analítica en tiempo real, múltiples lectores, reprocesamiento |
| **Kinesis Data Firehose** | Tubería de entrega | Destinos fijos | Búfer de ~60 s | Volcar streams en S3/Redshift/OpenSearch/Splunk, cero código |
| **Amazon MQ** | Broker tradicional | Basado en protocolos | Semántica de broker | Migración de MQTT/AMQP/JMS, sin cambios de código |

## Patrones de preguntas

> *"La capa web se satura por picos de tráfico; se están perdiendo pedidos"* → **SQS + Auto Scaling Group de trabajadores** (la cola amortigua el pico, los trabajadores escalan según la profundidad)
> *"Los mensajes deben procesarse en orden estricto y sin duplicados"* → **SQS FIFO** (orden + exactamente una vez; recuerda el límite de 300/3,000 msg/s)
> *"Un evento debe notificar a tres sistemas downstream, y ninguno puede perderlo aunque esté temporalmente caído"* → **Fan-out de SNS hacia múltiples colas SQS** (las colas retienen los mensajes para servicios inactivos)
> *"Algunos mensajes de SQS se están procesando dos veces"* → **Aumentar el visibility timeout** (el procesamiento dura más que la ventana de ocultación)
> *"Mensajes que fallan repetidamente están bloqueando la cola"* → **Dead-Letter Queue (DLQ) con MaxReceiveCount** (poner en cuarentena los mensajes envenenados)
> *"Analítica de clickstream: dos aplicaciones deben consumir los mismos datos en tiempo real, con capacidad de reprocesar lo de ayer"* → **Kinesis Data Streams** (múltiples consumidores + replay = sus dos golpes definitivos)
> *"Enviar telemetría IoT en streaming hacia S3 con la menor sobrecarga operativa, sin código personalizado"* → **Kinesis Data Firehose** (camión de reparto sin código hacia S3)
> *"Reducir el costo de consumidores sondeando una cola frecuentemente vacía"* → **Long polling (20 s)** (menos recepciones vacías)
> *"Migrar una aplicación on-premises de RabbitMQ/ActiveMQ que usa AMQP/JMS/MQTT sin reescribirla"* → **Amazon MQ** (nombres de protocolos = Amazon MQ)
> *"Las cargas útiles de los mensajes son de 1 MB, superando el límite de SQS"* → **Almacenar en Amazon S3 y enviar un puntero** (límite de 256 KB)
> *"Cada suscriptor debe recibir solo ciertos tipos de mensajes de un topic"* → **Filtrado de mensajes de SNS** (política de filtro por suscripción)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Desacoplar / amortiguar picos | SQS |
| Un mensaje → un trabajador, PULL | SQS |
| Procesado dos veces | Aumentar visibility timeout (por defecto 30 s) |
| Mensajes envenenados (poison messages) | DLQ + MaxReceiveCount |
| Costo de sondeos vacíos | Long polling (20 s) |
| Orden estricto + exactamente una vez | SQS FIFO (300 / 3,000 msg/s) |
| Mensaje > 256 KB | Amazon S3 + puntero |
| Retención | 4 días por defecto / 14 máx. |
| Uno → muchos, PUSH, instantáneo | SNS (no almacena nada) |
| Notificar a muchos de forma durable | SNS → múltiples SQS (fan-out) |
| Múltiples consumidores, mismos datos, replay | Kinesis Data Streams (24 h–365 d) |
| Rendimiento por shard | 1 MB/s entrada, 2 MB/s salida, orden por shard |
| Stream → S3, cero código, ~60 s | Kinesis Data Firehose (S3/Redshift/OpenSearch/Splunk) |
| MQTT / AMQP / JMS / RabbitMQ | Amazon MQ |
| Trabajadores escalan según profundidad de cola | ASG + métrica de cola de CloudWatch |

Cada arquitectura que has construido hasta ahora —contenedores, aplicaciones de Elastic Beanstalk, backends de API Gateway— se vuelve a prueba de balas en el momento en que deslizas uno de estos búferes entre sus piezas; el desacoplamiento es el superpoder silencioso detrás de casi todas las respuestas correctas del examen SAA-C03.
