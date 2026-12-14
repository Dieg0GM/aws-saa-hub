# Sección 13: AWS Lambda

## La idea

Imagina un contratista que **se materializa en tu puerta en el instante en que suena el timbre**, hace exactamente un trabajo, desaparece y te factura solo por los minutos que existió. Sin salario, sin tiempo ocioso, sin oficina. ¿Tocas el timbre mil veces a la vez? Mil contratistas se materializan en paralelo. **Eso es AWS Lambda: código sin computadora.**

Desglosemos eso: AWS Lambda es **cómputo serverless**. Subes una **función** (tu código), le indicas a AWS qué **evento** la dispara (una carga en Amazon S3, una llamada a API, una programación horaria) y AWS la ejecuta: aprovisionamiento, escalado y parcheo son invisibles para ti. Pagas **por milisegundo de ejecución**, y **escala automáticamente por evento**. Sin tráfico = sin costo. Esto es arquitectura *orientada a eventos (event-driven)*: ocurren cosas y el código reacciona.

### Límites estrictos — donde vive la mitad de las trampas

| Límite | Valor |
|---|---|
| **Tiempo máximo de ejecución** | **15 MINUTOS** |
| Memoria | **128 MB – 10 GB** |
| CPU | **escala CON la memoria** (no existe un control de CPU independiente) |
| Almacenamiento efímero `/tmp` | hasta **10 GB** |
| Paquete de despliegue | **50 MB comprimido (zip) / 250 MB descomprimido** |
| Imagen de contenedor | hasta **10 GB** |
| Concurrencia predeterminada por Region | **1,000** (ampliable) |

**LA trampa:** *"un trabajo de procesamiento de video de 2 horas"* → **NO es AWS Lambda** — techo de 15 minutos. Respuesta: **AWS Batch** o **ECS/Fargate**. **Step Functions** solo es correcta si el trabajo puede **dividirse en fragmentos de menos de 15 minutos cada uno**.

**LA trampa (la favorita contraintuitiva):** *"una función Lambda limitada por CPU es lenta — ¿cómo acelerarla?"* → **aumentar la memoria**. No hay ajuste de CPU; **más memoria = más CPU**. Parece una respuesta incorrecta. Es la correcta.

### Tres formas en que se invoca una función Lambda

Piensa en cómo llega el correo a tus manos: alguien **te lo entrega en mano y espera** respuesta, alguien **lo desliza por la ranura** y se marcha, o **tú caminas al apartado postal** y recoges un lote.

1. **Síncrona** (entregada en mano): el llamador **espera** el resultado. Clásico: **API Gateway** → AWS Lambda. Los errores regresan directamente al llamador.
2. **Asíncrona** (por la ranura): la fuente **EMPUJA (push)** el evento y se marcha — **Amazon S3, SNS, EventBridge**. Lambda lo encola y, si falla, **reintenta dos veces**; luego el evento se **pierde**, a menos que configures una **DLQ (Dead-Letter Queue) o un destino en caso de fallo (on-failure destination)**. **LA trampa:** *"los eventos invocados de forma asíncrona se pierden al fallar"* → **añadir una DLQ / destino de fallo**.
3. **Event Source Mapping** (apartado postal): para **SQS, Kinesis y DynamoDB Streams**, la fuente no toca la puerta: **Lambda EXTRAE (pull)**, sondeando el stream o la cola y tomando registros **en lotes**. Los lotes fallidos **regresan a la cola** y eventualmente pasan a la **propia DLQ de la cola**. Push vs pull: los que tocan la puerta (S3/SNS/EventBridge) frente a los buzones que debes visitar (SQS/Kinesis/DynamoDB Streams).

### Arranques en frío (cold starts) y las dos "concurrencias"

En la primera invocación tras un periodo de inactividad, AWS debe materializar al contratista: cargar el entorno de ejecución + código. Esa pausa es un **cold start**, y aparece descrita como *"picos esporádicos de latencia tras periodos de inactividad."*

Dos configuraciones de nombre parecido pero funciones opuestas — truco mnemotécnico: **P = Precalentado (Pre-warmed), R = Restringido (Restricted)**:

- **Provisioned Concurrency** = instancias **precalentadas** siempre listas → **elimina los cold starts**. Respuesta para preguntas de latencia.
- **Reserved Concurrency** = un **límite restringido** de cuántas copias pueden ejecutarse a la vez → **protege sistemas downstream** (p. ej., una base de datos heredada frágil que cae al superar 50 conexiones).

### AWS Lambda en una VPC

Por defecto, Lambda se ejecuta fuera de tu VPC y puede llegar a internet, pero no a tus recursos privados. Ponla **dentro de la VPC** (recibe una **ENI** — Elastic Network Interface — en tu subred) y podrá acceder a tu RDS privado... pero **PIERDE el acceso a internet**. ¿Necesitas ambos? **NAT Gateway** (o VPC Endpoints para servicios de AWS).

Y siempre que **Lambda hable con RDS**: cientos de funciones de vida corta abriendo cada una su propia conexión a la BD agotarán la base de datos. La respuesta es **RDS Proxy**: un agrupador de conexiones (connection pooler) que comparte un pool cálido de conexiones. Lambda + RDS en la misma oración → **RDS Proxy**, siempre.

### Detalles adicionales que el examen intercala

- **Execution role**: el **IAM Role adjunto a la función** ES su conjunto de permisos. "Lambda no puede escribir en DynamoDB" → corrige el execution role.
- **Layers**: empaqueta **librerías/dependencias compartidas** una sola vez y reutilízalas entre funciones.
- **Container images**: despliega Lambda como un contenedor de hasta **10 GB** — la respuesta cuando las dependencias superan el límite de 250 MB en zip.
- **Environment variables**: configuración fuera del código; cifra los secretos con **KMS**.
- **Regla programada de EventBridge → AWS Lambda** = **cron serverless**. Cualquier *"ejecutar una tarea cada noche a las 2 AM sin servidores"* → esto.

### Código en el borde: Lambda@Edge vs CloudFront Functions

Ambos ejecutan código en las Edge Locations de CloudFront; la división es potencia frente a velocidad:

| | **Lambda@Edge** | **CloudFront Functions** |
|---|---|---|
| Entorno de ejecución | Node.js/Python, hasta segundos | Solo JavaScript, **submilisegundo** |
| **Llamadas de red** | **SÍ** | **NO** |
| Puntos de enganche (hooks) | solicitud/respuesta de **viewer + origin** | solo solicitud/respuesta de **viewer** |
| Costo | tarifa base | **~1/6 del precio** |
| Uso | **validación de JWT/autenticación, selección de origen**, lógica real | **manipulación de cabeceras, reescrituras/redirecciones de URL** — ajustes triviales a escala masiva |

Regla: *necesita llamadas externas o lógica real* → **Lambda@Edge**; *ajuste trivial de cabeceras/URL en cada solicitud* → **CloudFront Functions**.

## Patrones de preguntas

> *"Trabajo de transcodificación de video de 90 minutos — ¿puede ejecutarse en AWS Lambda?"* → **No — AWS Batch / Fargate** (límite estricto de 15 minutos; Step Functions solo si es divisible en pasos de <15 min)
> *"Generar una miniatura cada vez que llega una imagen a S3"* → **Notificación de eventos de S3 → AWS Lambda** (el disparador asíncrono canónico)
> *"La API es rápida normalmente, pero presenta picos de latencia tras periodos de inactividad"* → **Provisioned Concurrency** (Precalentado = sin cold starts)
> *"El escalado de Lambda sobrecarga una base de datos heredada que solo soporta 50 conexiones"* → límite de **Reserved Concurrency** (Restringido) — y mencionar **RDS Proxy**
> *"Lambda debe consultar una base de datos RDS en una subnet privada"* → **conectar Lambda a la VPC + RDS Proxy** (agregar NAT Gateway si aún necesita internet)
> *"Una función intensiva en CPU es demasiado lenta"* → **aumentar la memoria** (la CPU escala con la memoria — la respuesta contraintuitiva)
> *"Ejecutar un script de limpieza cada noche a las 2 AM, sin servidores"* → **Programación de EventBridge → AWS Lambda** (cron serverless)
> *"Validar tokens JWT / llamar a un servicio externo de autenticación en el borde"* → **Lambda@Edge** (permite llamadas de red; CloudFront Functions no)
> *"Reescribir URLs o agregar cabeceras de seguridad en millones de solicitudes, lo más barato"* → **CloudFront Functions** (submilisegundo, ~1/6 del precio, sin red)
> *"Una función invocada de forma asíncrona falla y los eventos desaparecen"* → **DLQ / destino de fallo** (asíncrona reintenta dos veces y luego descarta)
> *"Lambda debe procesar mensajes de SQS"* → **Event Source Mapping** (Lambda extrae en lotes; los fallos regresan a la cola)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Trabajo > 15 minutos | NO Lambda → AWS Batch / Fargate |
| Divisible en pasos de <15 min | Step Functions |
| Función lenta limitada por CPU | Aumentar la memoria |
| Latencia por cold start | Provisioned Concurrency (Precalentado) |
| Proteger downstream / limitar invocaciones | Reserved Concurrency (Restringido) |
| Lambda + RDS | RDS Proxy (+ configuración de VPC) |
| Lambda en VPC perdió internet | NAT Gateway / VPC Endpoints |
| Fallos asíncronos perdidos | DLQ / destino de fallo |
| SQS / Kinesis / DynamoDB Streams | Event Source Mapping (pull, lotes) |
| S3 / SNS / EventBridge | Push asíncrono (2 reintentos) |
| Cron serverless | Programación de EventBridge → AWS Lambda |
| Dependencias compartidas | Layers |
| Dependencias > 250 MB | Imagen de contenedor (10 GB) |
| Permisos de la función | Execution role |
| Borde + llamadas de red / JWT | Lambda@Edge |
| Ajuste de cabeceras/URL en el borde, más barato | CloudFront Functions |
| Tiempo máx. / memoria / concurrencia | 15 min / 10 GB / 1,000 por defecto |

AWS Lambda es el pegamento de cada diagrama serverless que has construido hasta ahora —CloudFront hacia API Gateway hacia Lambda hacia DynamoDB— y con estas cuatro secciones ya dominas toda esa pila de principio a fin.
