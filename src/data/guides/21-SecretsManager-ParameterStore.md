# Sección 21: Secrets Manager y Parameter Store

## La idea

Toda aplicación tiene secretos — contraseñas de bases de datos, API keys, códigos de licencia — y el peor lugar para guardarlos es donde a los desarrolladores les encanta ponerlos: escritos directamente (hardcoded) en el código fuente. AWS te da dos cajas de seguridad, y todo el juego del examen consiste en hacerte elegir la correcta.

Imagina dos lugares para guardar una llave de repuesto de tu casa. **Parameter Store** es un **tablero con ganchos para llaves dentro de un armario cerrado**: económico (de hecho, gratuito), ordenado, con ganchos etiquetados en filas prolijas — tomas la llave que necesitas. **Secrets Manager** es un **sistema de tarjetas magnéticas de hotel**: cuesta dinero, pero **reemite automáticamente las tarjetas de forma programada**, de modo que incluso una tarjeta robada deja de servir por sí sola.

Aclaremos la jerga: ambos son almacenes administrados para valores de configuración y secretos, ambos **cifran con KMS** y ambos son consultados por las aplicaciones en tiempo de ejecución mediante API. **EL diferenciador es la ROTACIÓN AUTOMÁTICA** — y le pertenece únicamente a Secrets Manager.

## Secrets Manager — la rotación es todo el sentido

- **Rotación automática nativa**: para credenciales de **RDS, Redshift y DocumentDB**, Secrets Manager rota la contraseña usando una **función Lambda integrada** que administra por ti — cero código personalizado. Para cualquier otro sistema, proporcionas una función Lambda de rotación personalizada. **En el instante en que una pregunta dice «rotar automáticamente» → Secrets Manager. Siempre. Sin excepciones.**
- **$0.40 por secreto al mes** (+ una pequeña tarifa por cada 10k llamadas a la API).
- Secretos de hasta **64KB**.
- **Compartición entre cuentas (cross-account sharing)** mediante resource policies — «compartir un secreto con otra cuenta de AWS» → Secrets Manager.
- Cifrado con **KMS** y cada acceso queda registrado en **CloudTrail**.
- La rotación ocurre **sin tiempo de inactividad (without downtime)** — la aplicación simplemente obtiene el valor actual al conectarse.

## Parameter Store (SSM Parameter Store) — gratuito y jerárquico

- **El nivel estándar (Standard tier) es GRATUITO**: hasta **4KB** por parámetro, **10,000 parámetros**.
- **Rutas jerárquicas**: `/prod/db/password`, `/dev/db/password` — obtén toda una rama con una sola llamada `GetParametersByPath` y acota los permisos de IAM por ruta («dev solo puede leer `/dev/*`»).
- El tipo **SecureString** = valor **cifrado con KMS** — sí, Parameter Store también puede almacenar secretos cifrados.
- **Nivel avanzado (Advanced tier)**: **8KB**, **políticas de parámetros** (por ejemplo, notificación de expiración), mayor rendimiento — con una pequeña tarifa.
- **SIN rotación nativa.** Esa es la línea divisoria.

«Almacenar configuración de la aplicación / feature flags / claves de licencia / IDs de AMI» o la opción «**más económica**» → **Parameter Store**.

## La tabla comparativa (memoriza esto)

| | **Secrets Manager** | **Parameter Store** |
|---|---|---|
| **Rotación automática** | **SÍ — nativa para RDS/Redshift/DocumentDB** | **NO** |
| Costo | $0.40/secreto/mes | **GRATUITO** (standard tier) |
| Tamaño máximo | 64KB | 4KB (8KB advanced) |
| Jerarquía | nombres planos | **rutas** `/prod/db/...` |
| Compartición cross-account | **sí** | no (standard) |
| Cifrado KMS | siempre | tipo SecureString |
| Diseñado para | secretos que deben rotar | configuración + secretos que no rotan |

```
"rotate automatically"? ──yes──▶ Secrets Manager
        │no
"cheapest / config / hierarchy"? ──▶ Parameter Store
```

## El patrón en tiempo de ejecución (la respuesta para «corregir la contraseña hardcoded»)

Ambos se integran con la **inyección de entorno de Lambda y ECS**, y la arquitectura aprobada por el examen es siempre la misma:

```
App (EC2/Lambda/ECS)
  │  IAM role attached — NO credentials in code or env files
  ▼
GetSecretValue / GetParameter (at runtime)
  ▼
KMS decrypts transparently ──▶ app connects to DB
```

**LA trampa:** cualquier respuesta donde las credenciales permanezcan en el código, en una AMI, en un archivo de configuración en el repositorio o en una variable de entorno en texto plano es incorrecta. La solución es **obtenerlas en tiempo de ejecución mediante un IAM Role** — y si se menciona rotación, usar Secrets Manager para que la contraseña cambie **sin tiempo de inactividad** y la aplicación nunca lo note.

## Patrones de preguntas

> *"Rotar automáticamente la contraseña de la base de datos RDS cada 30 días."* → **Secrets Manager** (rotación nativa de RDS mediante Lambda integrada).

> *"Almacenar valores de configuración de la aplicación al menor costo posible."* → **Parameter Store standard tier** (gratuito).

> *"Organizar la configuración por entorno como /prod/db/url y /dev/db/url, con permisos de IAM acotados por entorno."* → **Rutas jerárquicas de Parameter Store**.

> *"Compartir un secreto de base de datos con una aplicación en otra cuenta de AWS."* → **Secrets Manager con resource policy cross-account**.

> *"Los desarrolladores escribieron la contraseña de la BD directamente en el código — ¿cuál es la solución?"* → **Secrets Manager + IAM Role, la app la obtiene en tiempo de ejecución** (nunca en código/archivos de entorno).

> *"Almacenar una clave de licencia cifrada sin costo."* → **Parameter Store SecureString** (cifrado con KMS y sigue siendo gratuito).

> *"Rotar credenciales sin tiempo de inactividad de la aplicación."* → **Secrets Manager** — la app obtiene el secreto vigente al momento de conectarse.

> *"El secreto consiste en 20KB de credenciales JSON."* → **Secrets Manager** (límite de 64KB; Parameter Store llega hasta 4/8KB).

> *"Auditar quién accedió al secreto de la base de datos."* → **Cualquiera de los dos servicios + CloudTrail** (todo acceso por API queda registrado).

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| «Rotación automática» (cualquier redacción) | Secrets Manager |
| Credenciales de RDS/Redshift/DocumentDB | Secrets Manager (Lambda de rotación integrada) |
| Almacén de configuración más barato / gratuito | Parameter Store standard |
| Rutas jerárquicas /prod/... | Parameter Store |
| Compartición de secretos cross-account | Secrets Manager |
| Parámetro cifrado, gratuito | Parameter Store SecureString |
| Secreto > 8KB | Secrets Manager (64KB) |
| Solución a contraseña hardcoded | Secrets Manager + IAM Role (obtención en tiempo de ejecución) |
| Rotación sin tiempo de inactividad | Secrets Manager |
| $0.40/secreto/mes | Secrets Manager |

Las claves de la Sección 20 cifran estos secretos, CloudTrail de la Sección 19 audita cada consulta que se les hace — las piezas de monitoreo, claves y secretos encajan entre sí, y exactamente así es como el examen te pondrá a prueba.
