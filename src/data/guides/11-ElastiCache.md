# Sección 11: ElastiCache

## La idea

Imagina a una bibliotecaria a la que le hacen siempre la misma pregunta: *"¿A qué hora cierran?"* La primera vez camina a la oficina trasera, revisa la carpeta de políticas y regresa: treinta segundos. Después de la centésima vez, pega una nota adhesiva en el mostrador principal: **"Cerramos a las 9."** Ahora cada respuesta toma medio segundo. No hizo la carpeta más rápida; dejó de consultarla para preguntas que ya había respondido. **Esa nota adhesiva es una caché.**

Una **caché** mantiene las respuestas a preguntas repetidas en **RAM** (memoria) en lugar de obligar a la base de datos a calcularlas de nuevo. La RAM es aproximadamente **1000 veces más rápida** que una consulta de base de datos en disco: tus tiempos de respuesta bajan de milisegundos a **microsegundos**, y tu base de datos deja de saturarse.

**ElastiCache** es el servicio de caché administrado de AWS. Ejecuta uno de dos motores de código abierto por ti —**Redis** o **Memcached**— encargándose del parcheo, monitoreo y failover. Un hecho crucial desde el principio: **ElastiCache REQUIERE cambios en el código de la aplicación.** Tu app debe programarse para consultar la caché primero. (Contrasta esto con **DAX**, que es compatible con la API de DynamoDB y requiere **cero** cambios de código: una distinción que al examen le encanta.)

El flujo que implementa tu aplicación:

```
App request
    │
    ▼
[Check ElastiCache] ──hit──► return in MICROSECONDS ✔
    │
   miss
    │
    ▼
[Query database] ──► get result ──► write into cache ──► return
                                    (next asker gets the sticky note)
```

### Redis vs Memcached — la única tabla que necesitas

| Capacidad | **Redis** | **Memcached** |
|---|---|---|
| Persistencia (sobrevive a reinicios) | ✔ | ✘ |
| Replicación + **failover automático Multi-AZ** | ✔ | ✘ |
| Respaldo y restauración | ✔ | ✘ |
| **Sorted sets** (tablas de clasificación / leaderboards) | ✔ | ✘ |
| Mensajería Pub/Sub | ✔ | ✘ |
| Multihilo (multi-threaded), ultrasimple | ✘ | ✔ |

La regla práctica: si la pregunta solicita **CUALQUIER** funcionalidad avanzada —durabilidad, failover, respaldos, leaderboard, pub/sub— la respuesta es **Redis**. Si dice *"la caché más simple posible, la pérdida de datos es aceptable, multihilo"* → **Memcached**. Redis gana alrededor del 90 % de las apariciones en el examen.

**Alerta de pregunta regalada:** *"tabla de clasificación (leaderboard) de videojuegos con ranking en tiempo real"* → **Redis sorted sets**. Los sorted sets mantienen los elementos ordenados por puntuación automáticamente: las consultas del top 10 son instantáneas. Si ves "leaderboard", ya terminaste de leer.

### El patrón de almacenamiento de sesiones (session store)

Imagina una capa web detrás de un **ALB y un Auto Scaling Group**. Una usuaria inicia sesión; el servidor #3 recuerda su sesión... en su propia memoria. Luego el ASG hace scale in, termina el servidor #3, y de repente se cierra su sesión. Esa es la frase delatora del examen: **"los usuarios pierden su sesión cuando se terminan o reducen instancias."**

La solución: vuelve la capa web **stateless** moviendo las sesiones a un almacén compartido y rápido fuera de las instancias: **ElastiCache for Redis** (o DynamoDB). Ahora cualquier servidor puede atender cualquier solicitud.

```
Users → ALB → [EC2] [EC2] [EC2]  ← stateless, disposable
                 └─────┴─────┘
                       ▼
              ElastiCache (Redis)  ← sessions live here
```

### Estrategias de caché — ¿cuándo escribes la nota adhesiva?

- **Lazy loading** (cache-aside): puebla la caché **ante un fallo de lectura (read miss)**. Como escribir una hoja de apuntes *durante* el examen: solo anotas las respuestas a las preguntas que realmente te hacen. Eficiente (solo se almacena en caché la información caliente), pero los datos pueden quedar **obsoletos (stale)** si la base de datos cambia por debajo, y cada miss paga una penalización de latencia.
- **Write-through**: actualiza la caché **en cada ESCRITURA** a la base de datos. La caché **nunca está obsoleta** y las lecturas siempre aciertan, pero realizas escrituras dobles y almacenas en caché muchos datos que nadie lee jamás.
- **TTL** (Time-To-Live) en las entradas en caché es el punto intermedio: los datos obsoletos expiran automáticamente después de N segundos.

**LA trampa:** *"los datos obsoletos son inaceptables"* (precios, inventario) → **write-through**, no lazy loading.

### El triángulo de descarga de lecturas

Tres servicios afirman "reducir la carga de lectura de la base de datos"; el escenario te indica cuál elegir:

| Patrón de lectura | Respuesta |
|---|---|
| Lecturas **repetidas e idénticas** (la misma página de producto 10,000 veces) | **ElastiCache** |
| Consultas **diversas / complejas / analíticas** (cada una diferente: la caché no puede ayudar) | **Read Replica** |
| DynamoDB + **"sin cambios de código"** | **DAX** |

**LA trampa:** *"las consultas de reportes de fin de mes ralentizan la aplicación"* → todas esas consultas son *diferentes*, por lo que la caché nunca acierta. Dirígelas a una **Read Replica**.

## Patrones de preguntas

> *"Páginas de productos populares generan miles de lecturas idénticas que sobrecargan RDS"* → **ElastiCache** (las lecturas repetidas pertenecen a la memoria)
> *"Leaderboard de videojuegos en tiempo real con clasificación de jugadores"* → **Redis sorted sets** (el ranking viene integrado — puntos gratis)
> *"Los usuarios pierden la sesión cuando el Auto Scaling Group termina instancias"* → **almacenar sesiones en ElastiCache for Redis** (hacer la capa web stateless)
> *"La caché debe sobrevivir al fallo de un nodo sin pérdida de datos"* → **Redis** (replicación + failover Multi-AZ; Memcached no tiene ninguno)
> *"La caché más sencilla, multihilo, perder datos en caché no es problema"* → **Memcached** (la única vez que gana)
> *"Los precios en caché nunca deben estar desactualizados"* → **write-through** (la caché se actualiza en cada escritura; lazy loading puede servir datos obsoletos)
> *"Consultas analíticas o de reportes extensas ralentizan la base de datos de producción"* → **Read Replica**, no una caché (las consultas diversas nunca aciertan en caché)
> *"Acelerar lecturas de DynamoDB sin modificar la aplicación"* → **DAX** (ElastiCache requeriría cambios de código)
> *"Mensajería publish/subscribe entre componentes de la app usando la capa de caché"* → **Redis** (pub/sub es exclusivo de Redis)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Lecturas idénticas repetidas saturando la BD | ElastiCache |
| Leaderboard / ranking | Redis sorted sets |
| Sesiones / capa web stateless | Redis (o DynamoDB) |
| Durabilidad, failover, respaldo, pub/sub | Redis |
| Más simple, multihilo, pérdida aceptable | Memcached |
| Caché nunca obsoleta | Write-through |
| Tolera obsolescencia, cachear solo datos calientes | Lazy loading (+ TTL) |
| Descarga de lecturas diversas/analíticas | Read Replica |
| DynamoDB + sin cambios de código | DAX |
| Microsegundos | Cualquier caché en memoria (ElastiCache/DAX) |

Ya dominas la caja de herramientas para "acelerar lecturas"; a continuación, la Sección 12 te entrega el catálogo de palabras clave de las bases de datos especializadas, donde cada motor existe para ganar exactamente un tipo de pregunta.
