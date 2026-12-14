# Sección 19: CloudWatch, CloudTrail y AWS Config

## La idea

Tres servicios "monitorean" AWS, y al examen le fascina intercambiarlos para confundirte: este es **EL trío más confundido** de la prueba. Aquí está la separación, y una vez que la ves ya no puedes dejar de verla.

Imagina un **hospital**. **CloudWatch** es el panel de monitores junto a la cama: frecuencia cardíaca, presión arterial, alarmas cuando un valor cruza un umbral — "**¿cómo está el paciente?**". **CloudTrail** es el libro de registro de visitas en la recepción: quién entró, qué hizo, cuándo y desde dónde — "**¿QUIÉN hizo QUÉ?**". **AWS Config** es la historia clínica del paciente: cuál *era* el estado del paciente en cualquier momento del pasado y si cumple las órdenes del médico — "**¿cómo lucía en el momento T y cumple con las normas?**".

Desglosemos eso: **CloudWatch** = rendimiento y salud (**métricas**, **logs**, **alarmas**). **CloudTrail** = **auditoría de API** — cada llamada a la API de AWS queda registrada. **AWS Config** = **historial de configuración + cumplimiento (compliance)** — instantáneas de la configuración de tus recursos a lo largo del tiempo, evaluadas frente a reglas.

Lee el verbo de la pregunta: *lento/alto/alerta* → CloudWatch. *Quién/eliminó/cambiado por quién* → CloudTrail. *Cómo era / cumple normativa* → AWS Config.

## CloudWatch — "¿cómo está funcionando?"

**Métricas (Metrics).** Números a lo largo del tiempo. EC2 envía **CPU, red y operaciones de disco por defecto**, pero el **uso de MEMORIA y el espacio en disco NO son métricas predeterminadas**. Para obtenerlas debes instalar el **CloudWatch agent** (métricas personalizadas). Esta es una trampa clásica: "alertar cuando la memoria de la instancia supere el 80 %" → la respuesta incluye el **CloudWatch agent + métrica personalizada**, nunca una métrica predeterminada.

**Alarmas (Alarms).** Observan una métrica, cruzan un umbral y ejecutan una acción: notificar a **SNS**, disparar **Auto Scaling** o ejecutar **acciones de EC2** (detener/terminar/recuperar). Las **Composite alarms** combinan varias alarmas con AND/OR para **reducir el ruido de alertas** — "se disparan demasiadas alarmas a la vez" → composite alarm.

**Logs.** Los **log groups** (por aplicación) contienen **log streams** (por instancia/contenedor). Retención configurable de **1 día a 10 años** (por defecto: para siempre). Tres funcionalidades potentes:

- **Metric filters**: convierten un patrón de log en una métrica — "**contar líneas ERROR** y generar alarma cuando > 100/min" → metric filter + alarma.
- **Logs Insights**: **lenguaje de consultas** similar a SQL para el análisis interactivo de logs.
- **Subscription filters**: transmiten eventos de log en **tiempo real** hacia **Kinesis o AWS Lambda** — "procesar logs a medida que llegan" → subscription filter.

Los **Dashboards** son **multi-Region (cross-region)**: un solo panel de control para una aplicación global.

## CloudTrail — "¿QUIÉN hizo QUÉ?"

Cada llamada a la API —clic en la consola, comando CLI, llamada SDK— queda registrada: identidad, hora, IP de origen, parámetros.

- **El historial de eventos de 90 días es gratuito** y automático. Para retención más larga, crea un **Trail → Amazon S3** (y hazlo un **trail multi-Region**: buena práctica y respuesta favorita).
- Los **Management events** (plano de control: crear/terminar/modificar recursos) se registran **por defecto**. Los **DATA events** (lecturas/escrituras **a nivel de objeto** en S3, invocaciones de Lambda) son **opcionales (opt-in) y tienen costo adicional** — **LA trampa:** *"¿quién eliminó el objeto en el bucket?"* → el CloudTrail predeterminado no puede decirlo; necesitas **data events habilitados**.
- **Log file integrity validation**: demuestra criptográficamente que los logs no fueron alterados — la palabra clave para "forense/tribunal".
- **CloudTrail Insights**: detecta **actividad de API inusual** (pico repentino de `TerminateInstances`).

## AWS Config — "¿cómo lucía y cumple con las normas?"

- Un **configuration recorder** toma instantáneas de la configuración de tus recursos cada vez que cambian, dándote una **línea de tiempo** por recurso — "¿cómo estaba configurado este Security Group **el martes pasado**?" → AWS Config.
- Las **Config rules** (**administradas** por AWS o **personalizadas** respaldadas por Lambda) evalúan el cumplimiento de forma continua: "ningún Security Group puede permitir SSH desde `0.0.0.0/0`". Los resultados se consolidan en un **panel de cumplimiento (compliance dashboard)**.
- **Remediación automática (auto-remediation)**: un recurso que no cumple puede disparar un **documento de SSM Automation** para corregirse solo — "cerrar automáticamente SSH abierto al mundo" → **Config rule + acción de remediación**.

**LA trampa: AWS Config NO previene nada.** **Detecta** y (opcionalmente) remedia *a posteriori*. Si la pregunta dice "**prevenir** que los usuarios hagan X" → eso es **SCPs** (o IAM), no AWS Config.

```
Question verb          →  Service
─────────────────────────────────
"is it slow/unhealthy?"→  CloudWatch
"who changed it?"      →  CloudTrail
"what was it / legal?" →  Config
```

**Resumen de una línea de X-Ray:** **trazado distribuido (distributed tracing)** a través de microservicios — sigue una sola solicitud a través de cada salto. *"¿Qué microservicio está añadiendo la latencia?"* → **X-Ray** (no CloudWatch: CloudWatch te dice que *un* servicio está lento; X-Ray te dice *qué salto* en la cadena de la solicitud es el culpable).

## Patrones de preguntas

> *"Determinar quién terminó una instancia EC2 de producción la semana pasada."* → **CloudTrail** (auditoría de API = quién hizo qué).

> *"Alertar cuando el uso de memoria de la aplicación supere el 80 % en EC2."* → **CloudWatch agent + métrica personalizada + alarma** (la memoria no es una métrica predeterminada).

> *"Disparar una alarma cuando la app registre más de 100 líneas ERROR en 5 minutos."* → **Metric filter en CloudWatch Logs + alarma**.

> *"Mostrar la configuración de un Security Group tal como estaba el martes pasado y marcar cualquier SG que permita SSH desde internet."* → **AWS Config** (línea de tiempo + regla administrada).

> *"Corregir automáticamente Security Groups que no cumplen normativa sin intervención manual."* → **Config rule + remediación con SSM Automation**.

> *"Una solicitud atraviesa 10 microservicios; encontrar cuál es el lento."* → **X-Ray** (trazado distribuido).

> *"Procesar entradas de log en tiempo real a medida que se escriben."* → **Subscription filter de CloudWatch Logs → Kinesis/AWS Lambda**.

> *"Identificar quién descargó un objeto específico de S3."* → **CloudTrail data events** (nivel de objeto = opt-in, costo adicional).

> *"Conservar registros de actividad de API durante 7 años, con prueba de integridad ante alteraciones."* → **Trail → Amazon S3 + log file integrity validation** (el historial gratuito dura solo 90 días).

> *"Impedir que cualquier persona en la organización desactive CloudTrail."* → **SCP** (AWS Config detecta; SCP previene).

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Rendimiento, salud, alarmas | CloudWatch |
| Quién hizo qué / auditoría de API | CloudTrail |
| Historial de configuración / cumplimiento | AWS Config |
| Métrica de memoria o espacio en disco de EC2 | CloudWatch agent (no predeterminada) |
| Contar patrón de log → alarma | Metric filter |
| Consultar logs interactivamente | Logs Insights |
| Streaming de logs en tiempo real | Subscription filter → Kinesis/AWS Lambda |
| Demasiadas alarmas / ruido | Composite alarm |
| "Quién" a nivel de objeto en S3 | CloudTrail data events (opt-in) |
| Logs más allá de 90 días | Trail → Amazon S3, multi-Region |
| Logs a prueba de manipulación | Log file integrity validation |
| Pico inusual de API | CloudTrail Insights |
| Corregir automáticamente incumplimientos | AWS Config + remediación SSM |
| PREVENIR acciones | SCP (nunca AWS Config) |
| Trazar a través de microservicios | X-Ray |

Ahora ya sabes quién vigila la casa — a continuación viene quién guarda las llaves: KMS y CloudHSM.
