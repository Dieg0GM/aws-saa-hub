# Sección 10: DynamoDB

## La idea

Imagina el guardarropa de un estadio gigante. Entregas tu abrigo y recibes el boleto **#48291**. Más tarde devuelves el boleto y —al instante— aparece tu abrigo. La persona del guardarropa nunca *busca* entre los percheros; el número del boleto le indica exactamente hacia qué gancho caminar. No importa si el estadio alberga a 500 personas o a 5 millones: un boleto, un gancho, una entrega inmediata. **Eso es DynamoDB.**

DynamoDB es la **base de datos NoSQL serverless** de AWS. Desglosemos eso:

- **Serverless** = nunca ves, parcheas, dimensionas ni te conectas a un servidor. Sin tipos de instancia, sin pools de conexiones, sin ventanas de mantenimiento. Simplemente llamas a una API.
- **NoSQL** = los datos viven como **items** (como filas) con atributos flexibles (como columnas, pero cada item puede tener atributos distintos). Sin joins, sin esquema rígido.

Su superpoder es la promesa que trae en la etiqueta: **latencia de milisegundos de un solo dígito a CUALQUIER escala**. Diez solicitudes por segundo o diez millones: la misma velocidad. Ese es el truco del guardarropa: cada consulta va directo a un gancho mediante una clave, nunca mediante una búsqueda exhaustiva.

### DynamoDB vs RDS — la primera bifurcación en cada pregunta

| Si el escenario dice... | Elige |
|---|---|
| Joins, consultas complejas, aplicación SQL existente, esquema relacional | **RDS / Aurora** |
| Escala masiva, serverless, búsquedas clave-valor, latencia de milisegundos, crecimiento impredecible | **DynamoDB** |

**LA trampa:** *"migrar sin cambios de código desde MySQL"* → eso es **RDS/Aurora**, nunca DynamoDB. NoSQL implica reescribir las consultas.

### Claves y particiones calientes (hot partitions)

Cada tabla necesita una **partition key** (el boleto del guardarropa: determina qué partición física almacena el item), más una **sort key** opcional (ordena los items *dentro* de una partición, de modo que un cliente pueda tener muchos pedidos ordenados por fecha).

DynamoDB distribuye los datos entre particiones aplicando un hash a la partition key. Si la clave de todos es `country = "USA"`, todo el tráfico golpea una sola partición —una **hot partition**— y sufres throttling mientras el resto de la tabla permanece inactiva.

**Regla: elige una partition key de alta cardinalidad** (muchos valores distintos: `user_id`, `order_id`), no una de baja cardinalidad (`status`, `country`, `date`).

```
Good key (user_id):            Bad key (country):
[P1][P2][P3][P4]               [P1][P2][P3][P4]
 ▲▲  ▲▲  ▲▲  ▲▲                ████  .   .   .
 even spread                    hot!  idle idle idle
```

### Modos de capacidad — la misma lógica que los precios de EC2

- **Provisioned**: declaras la capacidad de lectura/escritura por adelantado. **Más económico para tráfico estable y predecible.** Añade **Auto Scaling** para escalar dentro de límites. (Es tu instinto de Reserved Instances.)
- **On-Demand**: pagas por solicitud, sin planificación. **Elígelo para cargas de trabajo con picos, impredecibles o completamente nuevas** —ventas relámpago, aplicaciones nuevas con tráfico desconocido. (Es el instinto de EC2 On-Demand.)

**LA trampa:** *"la aplicación sufre throttling durante picos de tráfico impredecibles"* → cambia al modo **On-Demand**. No sobreaprovisiones.

### RCU / WCU — la aritmética del examen

| Unidad | Te otorga |
|---|---|
| **1 RCU** | **1 lectura strongly consistent**/seg, item ≤ 4 KB — o **2 lecturas eventually consistent**/seg |
| **1 WCU** | **1 escritura**/seg, item ≤ **1 KB** |

La consistencia eventual cuesta la mitad porque puede devolver una copia desactualizada por una fracción de segundo. **"Siempre debe leer la escritura más reciente"** → solicita una **lectura strongly consistent** (la predeterminada es eventual).

### Catálogo de funcionalidades → emparejador de escenarios

| Funcionalidad | Resumen en una línea |
|---|---|
| **DAX** (DynamoDB Accelerator) | Caché en memoria delante de DynamoDB: lecturas en **microsegundos**, **compatible con la API = CERO cambios de código**, funciona **únicamente** con DynamoDB. (¿Necesitas caché para cualquier otra cosa o flexibilidad a nivel de código? → ElastiCache.) |
| **Global Tables** | **Multi-Region ACTIVO-ACTIVO**: los usuarios leen *y escriben* localmente en cada Region y DynamoDB replica. Requiere **DynamoDB Streams habilitado**. Contraste: **Aurora Global Database = una sola Region de escritura** (escrituras activo-pasivo). |
| **DynamoDB Streams** | Un **flujo de cambios (change feed)**: cada inserción/actualización/eliminación se registra durante **24 horas**, disparando típicamente **AWS Lambda**. Palabra clave: *"reaccionar a cambios en items"*. |
| **TTL** (Time To Live) | Coloca un atributo de marca de tiempo de expiración en los items → DynamoDB **los elimina automáticamente GRATIS** (sin consumir WCU). La eliminación ocurre dentro de las ~**48 horas** posteriores a la expiración, no en el segundo exacto. Clásico: datos de sesión, tokens temporales. |
| **GSI** (Global Secondary Index) | Consulta la tabla por un **atributo diferente** (p. ej., por correo electrónico cuando la clave es `user_id`). Puede añadirse **EN CUALQUIER MOMENTO** y tiene su **propia capacidad**. |
| **LSI** (Local Secondary Index) | *Sort* key alternativa con la misma partition key, pero solo puede crearse **al momento de crear la tabla**. **LA trampa:** si la tabla ya existe, LSI es la respuesta incorrecta; elige **GSI**. |
| **Transactions** | **ACID** a través de múltiples items/tablas — todo o nada. Cuesta **2x** de capacidad. Palabra clave: *"atómico"*, *"todos tienen éxito o ninguno"*. |
| **PITR** (Point-In-Time Recovery) | Respaldo continuo, permite restaurar a cualquier segundo de los últimos **35 días**. |

### Dos clásicos adicionales del examen

**La arquitectura serverless por excelencia** — memoriza la cadena:

```
User → CloudFront → API Gateway → Lambda → DynamoDB
        (CDN)       (front door)   (code)    (data)
```

Cualquier pregunta que pida una "arquitectura web/API completamente serverless" está ensamblando esta cadena.

**Límite de 400 KB por item.** Un item no puede superar los 400 KB. ¿Almacenar imágenes o documentos? **Coloca el objeto en Amazon S3 y guarda el puntero de S3 (clave/URL) en DynamoDB.** Este patrón de S3 más puntero es una respuesta correcta recurrente.

## Patrones de preguntas

> *"Una venta relámpago provoca picos impredecibles; la tabla sufre throttling"* → **Modo de capacidad On-Demand** (el pago por solicitud absorbe los picos)
> *"Reducir la latencia de lectura a microsegundos sin cambiar el código de la aplicación"* → **DAX** (caché compatible con la API, exclusivo de DynamoDB)
> *"Usuarios globales necesitan lecturas Y escrituras de baja latencia en cada Region"* → **Global Tables** (activo-activo; Aurora Global Database solo tiene un escritor)
> *"Ejecutar lógica personalizada cada vez que se agregan o modifican items"* → **DynamoDB Streams + AWS Lambda** (el flujo de cambios de 24 horas dispara funciones)
> *"Eliminar automáticamente registros de sesión después de 30 minutos, sin costo"* → **TTL** (eliminación automática gratuita, ventana de ~48 h)
> *"Tabla con clave `user_id`, pero la app también debe consultar por correo electrónico"* → **GSI** (nuevo atributo de consulta, agregable en cualquier momento — LSI es el señuelo de solo creación)
> *"Debitar una cuenta y acreditar otra — ambas operaciones o ninguna"* → **DynamoDB Transactions** (ACID, costo de 2x capacidad)
> *"Almacenar documentos de 2 MB por registro"* → **Amazon S3 para el objeto, DynamoDB guarda el puntero** (límite de 400 KB por item)
> *"La aplicación debe ver siempre la escritura más reciente"* → **Lectura strongly consistent** (1 RCU frente a 2 lecturas eventuales)
> *"Los reportes requieren joins entre muchas tablas"* → **RDS/Aurora**, no DynamoDB (relacional = SQL)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| NoSQL serverless, clave-valor, cualquier escala | DynamoDB |
| Joins / SQL complejo | RDS o Aurora en su lugar |
| Tráfico con picos / desconocido | Modo On-Demand |
| Tráfico estable y predecible | Provisioned (+ Auto Scaling) |
| Microsegundos, sin cambios de código | DAX |
| Multi-Region activo-activo | Global Tables (requiere DynamoDB Streams) |
| Reaccionar a cambios en items | DynamoDB Streams → AWS Lambda |
| Expirar items automáticamente gratis | TTL |
| Consultar por otro atributo, tabla existente | GSI (LSI = trampa de momento de creación) |
| Múltiples items atómicos | Transactions (costo 2x) |
| Restaurar a cualquier segundo, 35 días | PITR |
| Item > 400 KB | Amazon S3 + puntero |
| 1 RCU | 1 lectura strong o 2 lecturas eventuales ≤ 4 KB |
| 1 WCU | 1 escritura ≤ 1 KB |

DynamoDB te ofrece respuestas en milisegundos para siempre — pero cuando incluso los milisegundos resultan demasiado lentos, recurres a la capa en memoria, y ahí es donde ElastiCache (Sección 11) toma el relevo.
