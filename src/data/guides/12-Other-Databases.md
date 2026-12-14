# Sección 12: Otras bases de datos (catálogo de palabras clave)

## La idea

Piensa en la pared de una ferretería: cincuenta destornilladores, y cada uno existe exactamente para una cabeza de tornillo. No necesitas *dominar* ninguno de ellos: necesitas mirar el tornillo y tomar el mango correcto. Las bases de datos especializadas de AWS son esa pared. **Cada motor tiene UNA palabra clave identificadora**, y la pregunta del examen siempre te entrega el tornillo. Esta sección es puro reconocimiento de patrones: entra palabra clave, sale servicio.

Pero primero, un concepto desde cero, porque sostiene la mitad del catálogo:

### OLTP vs OLAP

- **OLTP** — OnLine **Transaction** Processing: **muchas operaciones pequeñas**. *"Obtén el pedido #123."* *"Actualiza la dirección de este usuario."* Millones al día, tocando unas pocas filas cada una. Es tu base de datos de aplicación diaria: RDS, Aurora, DynamoDB. Almacenamiento orientado a filas (toma el registro completo de una vez).
- **OLAP** — OnLine **Analytical** Processing: **pocos escaneos enormes**. *"Ingresos promedio por región por mes a lo largo de cinco años."* Una sola consulta lee miles de millones de filas pero solo 3 columnas. Los almacenes de datos especializados usan **almacenamiento columnar**: los datos se almacenan columna por columna, de modo que escanear `revenue` no arrastra todos los demás campos desde el disco. Masivamente más rápido para analítica, y además las columnas se comprimen de maravilla.

**LA trampa (el pecado capital):** *"los analistas ejecutan grandes consultas de reportes contra la base de datos de producción y la aplicación se ralentiza."* Nunca ejecutes analítica en tu base de datos OLTP de producción. La respuesta siempre es: mueve la analítica a **Redshift** (o a una Read Replica / Athena, según el escenario).

### El catálogo — una señal por servicio

| Servicio | La ÚNICA señal identificadora |
|---|---|
| **Redshift** | **Data warehouse.** Palabras clave: *OLAP, BI, analítica, escala de petabytes, columnar.* Carga datos en él y apunta Tableau/QuickSight allí. **Redshift Spectrum** = consultar datos **que siguen almacenados en Amazon S3** desde Redshift **sin cargarlos**. **Redshift Serverless** = el mismo data warehouse, sin clúster que administrar, pago por uso. |
| **Athena** | **SQL directamente sobre archivos en Amazon S3.** Completamente **serverless**, pagas **$5 por TB escaneado**. Palabra clave: *"analizar logs en S3 con SQL, sin infraestructura"*. |
| **Neptune** | **Base de datos de grafos.** Datos compuestos principalmente de *relaciones*: **redes sociales, motores de recomendación, anillos de fraude, grafos de conocimiento.** "Amigos de amigos" → Neptune. |
| **QLDB** | **Libro mayor (ledger).** Historial **inmutable y verificable criptográficamente**: nada puede cambiarse ni eliminarse jamás, y puedes *demostrarlo*. **Centralizado** (un solo propietario). |
| **Managed Blockchain** | Como QLDB pero **descentralizado**: **múltiples partes** que no confían entre sí realizan transacciones **sin una autoridad central**. QLDB vs Managed Blockchain = un propietario vs múltiples partes. |
| **Timestream** | Base de datos de **series de tiempo (time-series)**. **Datos de sensores IoT, telemetría, métricas de DevOps**: mediciones con marca de tiempo que llegan continuamente y se consultan por ventana de tiempo. |
| **DocumentDB** | La palabra clave es literalmente **"MongoDB"**. Base de datos documental administrada compatible con MongoDB. Ves MongoDB → marcas DocumentDB → sigues adelante. |
| **Keyspaces** | La palabra clave es literalmente **"Cassandra"**. Compatible con Apache Cassandra, serverless. |
| **OpenSearch** | **Búsqueda de texto completo / difusa (fuzzy search)** + **analítica de logs con paneles** (los antiguos Elasticsearch/Kibana). Busca "zapatilas de correr" y aun así encuentra zapatillas de correr. |

### Las dos comparaciones que merecen 30 segundos extra

**Athena vs Redshift** — ambos hacen analítica SQL, entonces ¿cuál elegir?

```
Data stays in S3, ad-hoc, occasional, zero infra  →  ATHENA
Data loaded into a warehouse, heavy repeated BI,
complex joins, dashboards all day                 →  REDSHIFT
(Middle child: query S3 FROM your existing
 Redshift cluster without loading                 →  SPECTRUM)
```

**Optimización de costos en Athena** — esto aparece casi **literalmente**: *"reducir los costos de consultas en Athena / mejorar el rendimiento."* Athena factura por TB **escaneado**, así que escanea menos:
1. Convierte los archivos a **formatos columnares — Parquet u ORC** (lee solo las columnas necesarias),
2. **Comprime** los datos,
3. **Particiona** los datos (p. ej., por fecha, para que las consultas omitan carpetas irrelevantes).

Los tres reducen los bytes escaneados = factura más baja. Memoriza el trío.

**Patrón combinado de OpenSearch:** DynamoDB **no puede hacer búsqueda difusa (fuzzy) ni de texto completo** (es un guardarropa, no un bibliotecario). La solución del examen: **DynamoDB + DynamoDB Streams → AWS Lambda → OpenSearch**: las escrituras llegan a DynamoDB, el flujo de cambios las copia en OpenSearch, y las consultas de búsqueda van a OpenSearch.

## Patrones de preguntas

> *"El equipo de BI necesita un data warehouse a escala de petabytes para consultas analíticas complejas"* → **Redshift** (OLAP, columnar, diseñado para BI)
> *"Consultar datos en S3 desde el clúster existente de Redshift sin cargarlos"* → **Redshift Spectrum** (extiende el data warehouse hacia S3)
> *"Ejecutar consultas SQL ocasionales sobre logs de ALB/VPC almacenados en S3, con configuración mínima"* → **Athena** (SQL serverless sobre S3)
> *"Reducir costos de Athena y acelerar las consultas"* → **Parquet/ORC + compresión + particionamiento** (la factura = TB escaneados, así que escanea menos)
> *"Una app social necesita recomendaciones de amigos de amigos / detectar anillos de fraude"* → **Neptune** (relaciones = grafos)
> *"Historial completo, inmutable y verificable criptográficamente de registros financieros, una sola organización"* → **QLDB** (ledger centralizado)
> *"Múltiples empresas realizan transacciones sin una autoridad central de confianza"* → **Managed Blockchain** (descentralizado — el opuesto de QLDB)
> *"Millones de lecturas de sensores IoT por minuto, analizadas en ventanas de tiempo"* → **Timestream** (series de tiempo)
> *"Migrar una carga de trabajo de MongoDB a un servicio administrado de AWS"* → **DocumentDB** (coincidencia de palabra clave, listo)
> *"Migrar una carga de trabajo de Cassandra"* → **Keyspaces** (coincidencia de palabra clave, listo)
> *"Un catálogo de productos necesita búsqueda de texto completo tolerante a errores tipográficos; los datos están en DynamoDB"* → **OpenSearch** (mediante DynamoDB Streams → AWS Lambda; DynamoDB no puede hacer búsqueda difusa)
> *"Los reportes de los analistas están ralentizando la base de datos OLTP de producción"* → **sacar la analítica de producción** — hacia Redshift (el pecado capital, corregido)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Data warehouse / OLAP / BI / petabytes | Redshift |
| Consultar S3 desde Redshift, sin cargar | Redshift Spectrum |
| SQL sobre S3, serverless, ad-hoc / logs | Athena |
| Reducir costo de Athena | Parquet/ORC + comprimir + particionar |
| Grafo / redes sociales / anillo de fraude / recomendaciones | Neptune |
| Ledger inmutable y verificable, centralizado | QLDB |
| Descentralizado, múltiples partes, sin autoridad central | Managed Blockchain |
| Series de tiempo / IoT / telemetría / métricas | Timestream |
| "MongoDB" | DocumentDB |
| "Cassandra" | Keyspaces |
| Búsqueda de texto completo / difusa, paneles de logs | OpenSearch |
| Analítica saturando BD OLTP de producción | Moverla — Redshift |

Ahí tienes cada base de datos de la caja de herramientas ordenada por cabeza de tornillo; ahora la Sección 13 pasa al componente que une todos estos servicios con código: AWS Lambda.
