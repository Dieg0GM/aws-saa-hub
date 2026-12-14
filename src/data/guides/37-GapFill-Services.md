# Sección 37: Los Servicios de Relleno (pequeños pero evaluados)

## La idea

Ya construiste los rascacielos — EC2, S3, VPC, RDS. Esta sección es el **especiero**: docenas de frascos pequeños que usarás una sola vez, pero cuando la receta pide azafrán, solo el azafrán sirve. Cada uno de estos servicios aparece en el examen **una o dos veces**, casi siempre como una pregunta pura de **emparejamiento por palabra clave**. No necesitas profundidad; necesitas escuchar la palabra señal y pegar la etiqueta correcta. Eso convierte esta sección en la de mayor rendimiento de puntos por minuto que vas a estudiar — puntos fáciles escondidos a plena vista.

Lee cada entrada como: *palabra clave señal → servicio*. Así es literalmente como funcionan las preguntas.

## Migración y mensajería

**Amazon MQ** — broker de mensajería administrado para **ActiveMQ / RabbitMQ**. Señal: *"la aplicación existente usa **MQTT / AMQP / JMS** (protocolos de mensajería estándar de la industria) y debe migrarse con **mínima reescritura**."* **LA trampa:** para aplicaciones **nuevas**, AWS quiere **SQS/SNS** — Amazon MQ es solo para migrar aplicaciones existentes basadas en brokers.

**Application Migration Service (MGN)** — la herramienta de **lift-and-shift (rehost)**. Instala un agente en tus servidores on-premises, realiza **replicación continua a nivel de bloque** hacia AWS y luego haces el **corte (cutover)** a EC2 con minutos de inactividad. Señal: *"migrar servidores a AWS con cambios mínimos."*

**Elastic Disaster Recovery (DRS)** — el gemelo de MGN, pero para **DR en lugar de migración**: misma replicación continua, pero solo lanzas las instancias de recuperación cuando ocurre un desastre. **RPO en segundos, RTO en minutos**, y resulta económico mientras está inactivo. Señal: *"recuperación ante desastres rentable para servidores físicos/virtuales/en la nube."*

**DMS + SCT** — **Database Migration Service** mueve bases de datos (y puede hacer **replicación continua**, manteniendo el origen en vivo durante la migración). Si los motores son distintos — Oracle → Aurora — eso es una migración **heterogénea** y agregas primero la **Schema Conversion Tool (SCT)**. Mismo motor = solo DMS; **motor distinto = DMS + SCT**.

**Las 7 R de la migración** — una línea por cada una:

| R | Significado |
|---|---|
| **Rehost** | Lift-and-shift, sin cambios (MGN) |
| **Replatform** | Lift-and-tinker (por ejemplo, MySQL autogestionado → RDS) |
| **Repurchase** | Dejarlo atrás y comprar SaaS en su lugar |
| **Refactor** | Rediseñar la arquitectura para la nube (por ejemplo, monolito → serverless) |
| **Relocate** | Mover VMware en bloque (VMware Cloud on AWS) |
| **Retain** | Mantenerlo on-premises por ahora |
| **Retire** | Apagarlo, de todas formas nadie lo usaba |

## Certificados y utilidades de red

**ACM (AWS Certificate Manager)** — **certificados TLS/SSL públicos gratuitos** con **renovación automática**, asociables a ALB, CloudFront y API Gateway. Dos hechos de examen: un certificado para **CloudFront DEBE vivir en us-east-1** (cualquier Region sirve para un ALB regional), y **no puedes exportar certificados públicos de ACM para instalarlos en una instancia EC2** — ACM solo se adjunta a servicios integrados.

**Egress-Only Internet Gateway** — el **"NAT Gateway" para IPv6**. Todas las direcciones IPv6 son públicas, así que NAT no aplica; este gateway permite que las instancias IPv6 hagan conexiones **solo salientes (outbound-only)** mientras bloquea las entrantes. Señal: *"instancias IPv6 necesitan salida a internet, sin tráfico entrante."*

**Endpoints de Route 53 Resolver** — tubería DNS híbrida. **Inbound endpoint**: consultas DNS **on-premises → VPC** (tu centro de datos resuelve nombres privados de AWS). **Outbound endpoint**: consultas DNS **VPC → on-premises** (AWS resuelve tus nombres corporativos). Recuérdalo desde el punto de vista de la VPC: ¿en qué dirección *entran o salen las consultas*?

## Infraestructura en el borde (edge) e híbrida

| Servicio | Resumen en una línea | Palabra clave señal |
|---|---|---|
| **Outposts** | Racks gestionados por AWS instalados físicamente **en TU centro de datos** | "residencia de datos", "debe permanecer on-premises pero usar APIs de AWS" |
| **Local Zones** | Extensión de AWS en una **ciudad metropolitana** cerca de tus usuarios | "latencia de **un solo dígito de milisegundos** para usuarios en Los Ángeles" |
| **Wavelength** | Cómputo de AWS integrado en **redes móviles 5G de operadoras** | "5G", "borde móvil (mobile edge)" |

## Familia de analítica

| Servicio | Resumen en una línea | Palabra clave señal |
|---|---|---|
| **AWS Glue** | **ETL serverless** (extraer-transformar-cargar) + **Data Catalog** + crawlers que descubren esquemas automáticamente | "preparación/catálogo de datos serverless" |
| **EMR** | Clúster administrado de **Hadoop/Spark**; usa **Spot Instances para nodos de tareas (task nodes)** para bajar costos | "**Apache Spark**", "frameworks de big data" |
| **MSK** | **Apache Kafka** administrado | la palabra "**Kafka**" — eso es todo |
| **Athena** | Consultas SQL directamente sobre S3, pago por consulta (este ya lo conoces) | "consultar S3 con SQL" |
| **QuickSight** | **Tableros de BI** y visualizaciones | "tableros de negocio para gerencia" |
| **Lake Formation** | Construir un **data lake** rápido + **control de acceso granular (filas/columnas)** | "data lake central con permisos granulares" |
| **AppFlow** | Mover datos desde **aplicaciones SaaS (Salesforce, Slack) → S3/Redshift**, sin código | "datos de Salesforce hacia S3" |

**LA trampa:** "streaming" por sí solo → Kinesis; pero si se nombra explícitamente "**Kafka**" → **MSK**. AWS respeta el nombre propio.

## Servicios de ML en una línea (puro emparejamiento de palabras clave)

| Servicio | Qué hace | Señal |
|---|---|---|
| **Rekognition** | Analizar **imágenes/video** | detección de rostros, moderación de contenido |
| **Transcribe** | **Voz → texto** | transcripción de llamadas, subtítulos |
| **Polly** | **Texto → voz** | "la app lee artículos en voz alta" |
| **Translate** | Traducción de idiomas | "localizar a 12 idiomas" |
| **Comprehend** | **NLP / análisis de sentimiento** | "sentimiento en reseñas de clientes" |
| **Textract** | **Extraer texto + datos de formularios/facturas escaneadas** — entiende tablas y campos, **más allá de un OCR simple** | "procesar documentos/formularios escaneados" |
| **Kendra** | **Búsqueda inteligente de documentos** (respuestas en lenguaje natural a partir de tus documentos) | "búsqueda empresarial en wikis/manuales" |
| **Personalize** | Motor de **recomendaciones** | "los clientes también compraron" |
| **Forecast** | **Predicciones** de series temporales | "predecir demanda de inventario" |
| **Lex** | **Chatbots** (la tecnología detrás de Alexa) | "bot conversacional" |
| **SageMaker** | Construir/entrenar/desplegar **modelos de ML personalizados** | "científicos de datos necesitan entrenar modelos" |

**LA trampa:** extracción de facturas/formularios escaneados → **Textract**, no Rekognition (imágenes ≠ documentos) y no Comprehend (eso es significado, no extracción).

## Suite de Systems Manager (SSM)

Un solo servicio con varias funciones favoritas del examen:

- **Session Manager** — acceso a consola (shell) en instancias **sin llaves SSH, sin bastion host, sin puerto 22 abierto**, todo registrado. Señal: *"acceso seguro a instancias sin abrir puertos entrantes."*
- **Run Command** — ejecutar scripts **en toda una flota** a la vez, sin SSH.
- **Patch Manager** — **parcheo automatizado de sistemas operativos** según un calendario (ventanas de mantenimiento).
- **Híbrido**: instala el agente SSM en **servidores on-premises** y gestiónalos junto con EC2.

## Servicios de desarrollo y aplicaciones

**AWS Batch** — ejecuta **trabajos por lotes largos** como contenedores Docker; los programa automáticamente en EC2/Spot por ti. Señal: *"el trabajo se ejecuta durante horas"* — la salida de escape del **límite de 15 minutos de AWS Lambda**.

**AppSync** — API **GraphQL** administrada. Palabras señal: "**GraphQL**", "**suscripciones en tiempo real**", "**sincronización offline**" para móviles. Cualquiera de las tres → AppSync.

**Amplify** — **inicio rápido** para aplicaciones web/móviles full-stack: alojamiento, autenticación y backend conectados de inmediato. Señal: *"el equipo de frontend quiere construir y desplegar rápido sin gestionar infraestructura."*

**SES (Simple Email Service)** — enviar **correos electrónicos de aplicaciones** a escala (recibos, notificaciones, marketing). Señal: *"la aplicación debe enviar correos electrónicos."* (Los correos de SNS son alertas de texto plano para operaciones; SES es para correo real).

**S3 Batch Operations** — ejecuta una operación sobre **miles de millones de objetos EXISTENTES**: copiar, etiquetar, restaurar o — el favorito del examen — **"cifrar todos los objetos existentes en el bucket"**. El cifrado predeterminado del bucket solo cubre cargas *nuevas*; S3 Batch Operations corrige el histórico.

**Clonación de Aurora (Aurora cloning)** (repaso) — **clon copy-on-write** de una BD Aurora de producción en minutos, sin copia completa, económico. Señal: *"probar contra datos de producción rápidamente sin impactar producción."*

**X-Ray** — **trazado distribuido (distributed tracing)**: sigue una solicitud a través de microservicios para encontrar el salto lento o defectuoso. Señal: *"identificar cuellos de botella de rendimiento entre microservicios."* (CloudWatch = métricas/logs; X-Ray = el recorrido de la solicitud).

**AWS Artifact** — portal de autoservicio para descargar **informes de cumplimiento de AWS** (SOC, PCI, ISO). Señal: *"los auditores necesitan prueba del cumplimiento normativo de AWS."* Sin agentes, sin configuración — solo el mostrador de descarga para el papeleo.

## Patrones de preguntas

> *"Una aplicación on-premises existente usa RabbitMQ con AMQP; migrar con cambios mínimos de código"* → **Amazon MQ** (palabras clave de protocolo = MQ; SQS implicaría reescribir)

> *"HTTPS en CloudFront con un dominio personalizado — ¿dónde debe estar el certificado?"* → **ACM en us-east-1** (CloudFront solo lee certificados desde N. Virginia)

> *"Instancias solo IPv6 necesitan acceso saliente a internet pero deben bloquear el entrante"* → **Egress-Only Internet Gateway** (la respuesta para IPv6; NAT Gateway es IPv4)

> *"Extraer automáticamente campos y tablas de facturas escaneadas"* → **Textract** (formularios/documentos, más allá de OCR — no Rekognition)

> *"Migrar un clúster autogestionado de Apache Kafka sin cambios en la aplicación"* → **MSK** (la palabra Kafka hace todo el trabajo)

> *"Una aplicación móvil necesita una API GraphQL con sincronización de datos en tiempo real"* → **AppSync** (GraphQL/suscripciones/offline = AppSync siempre)

> *"Aplicar automáticamente parches de seguridad del SO a 500 instancias EC2 cada mes"* → **SSM Patch Manager** (parcheo programado de flota)

> *"Cifrar todos los objetos existentes ya almacenados en un bucket de S3"* → **S3 Batch Operations** (el cifrado predeterminado solo cubre objetos nuevos)

> *"El equipo de datos necesita Apache Spark administrado para procesamiento nocturno a bajo costo"* → **EMR con nodos de tareas Spot** (Spark = EMR; Spot = económico)

> *"Las regulaciones exigen que las cargas de trabajo se ejecuten en el centro de datos de la empresa usando servicios de AWS"* → **Outposts** (racks de AWS en tus instalaciones — residencia de datos)

> *"Acceso shell a instancias privadas sin llaves SSH ni bastion hosts"* → **SSM Session Manager** (sin puerto 22, totalmente auditado)

> *"Migrar Oracle a Aurora PostgreSQL"* → **DMS + SCT** (motores diferentes = heterogéneo = agregar Schema Conversion Tool)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| MQTT / AMQP / JMS, mínima reescritura | Amazon MQ |
| Lift-and-shift de servidores (rehost) | MGN |
| Replicación para DR, RPO en segundos | Elastic Disaster Recovery (DRS) |
| Migración de BD, motores distintos | DMS + SCT |
| Certificados TLS gratuitos con autorrenovación | ACM |
| Region de certificado para CloudFront | us-east-1 (siempre) |
| Solo salida para IPv6 | Egress-Only Internet Gateway |
| DNS on-premises → VPC | Resolver inbound endpoint |
| DNS VPC → on-premises | Resolver outbound endpoint |
| Racks de AWS en tu centro de datos | Outposts |
| Latencia de un dígito de ms a una metrópoli | Local Zones |
| Borde 5G | Wavelength |
| ETL serverless + catálogo | AWS Glue |
| Spark / Hadoop | EMR |
| Kafka | MSK |
| Tableros de BI | QuickSight |
| Data lake + acceso granular | Lake Formation |
| SaaS → S3 | AppFlow |
| Análisis de imágenes/video | Rekognition |
| Voz → texto / texto → voz | Transcribe / Polly |
| Sentimiento | Comprehend |
| Formularios/facturas escaneadas | Textract |
| Búsqueda inteligente de documentos | Kendra |
| Recomendaciones / pronósticos / chatbots | Personalize / Forecast / Lex |
| ML personalizado | SageMaker |
| Acceso sin SSH / scripts en flota / parcheo automático | Session Manager / Run Command / Patch Manager |
| Trabajos por lotes > 15 min, Docker | AWS Batch |
| GraphQL, sincronización offline | AppSync |
| Inicio rápido full-stack | Amplify |
| Correos de aplicación | SES |
| Operaciones masivas en objetos S3 existentes | S3 Batch Operations |
| Copia instantánea de BD prod para pruebas | Aurora cloning |
| Trazado distribuido | X-Ray |
| Informes de cumplimiento para auditores | AWS Artifact |

Ese es el último frasco del especiero — ya cubriste toda la cocina de SAA-C03. Duerme bien, lee primero la última oración y ve a recoger tu certificación.
