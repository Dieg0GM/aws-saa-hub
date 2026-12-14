# Sección 8: CloudFront & Global Accelerator

## La idea

Este es el problema de física que AWS no puede hacer desaparecer: **lejos = lento**. Tu aplicación vive en `us-east-1`, tu usuario está en Singapur y cada solicitud tiene que cruzar medio planeta — cientos de milisegundos de latencia, pérdida de paquetes en el inestable internet público, usuarios insatisfechos.

AWS te ofrece **dos estrategias opuestas** para combatir la distancia, y al examen le encanta comprobar si sabes distinguirlas:

1. **CloudFront: acerca el CONTENIDO.** Almacena en caché copias de tus archivos en **más de 400 Edge Locations** en todo el mundo. Piensa en una **cadena de librerías**: en lugar de que cada cliente vuele a un único almacén, la cadena coloca los libros populares en los estantes de las tiendas locales. El primer cliente espera el envío (cache miss); todos los siguientes lo toman directo del estante (cache hit).
2. **Global Accelerator: haz el VIAJE más rápido.** No se cachea nada, no se copia nada. En cambio, el tráfico del usuario **entra a la red troncal privada (backbone) de AWS en la Edge Location más cercana** y viaja por la fibra propia de AWS el resto del camino — una **autopista privada** en lugar del congestionado internet público. El mismo almacén, una carretera mucho mejor.

```
CloudFront:            Global Accelerator:
User → edge (CACHED!)  User → nearest edge → AWS backbone → your app
       done.                   (in the path, no caching, every packet)
```

Acercar el contenido vs acelerar el viaje. Aférrate a eso y la mayoría de las preguntas se resuelven solas.

## CloudFront (CDN — Content Delivery Network)

- **Orígenes (Origins)** = de dónde obtiene CloudFront el contenido real: **buckets de S3, ALBs o cualquier servidor HTTP** (incluso fuera de AWS).
- **TTL (Time To Live)** = cuánto tiempo conserva una Edge Location una copia en caché. **Mayor TTL → menos viajes al origen → menor carga en el origen** ("reducir carga en el origen" = aumentar TTL / mejorar caché).
- **Invalidation** = forzar la expiración anticipada de contenido en caché (p. ej., `/*` para todo). **Cuesta dinero** — el hábito económico es usar nombres de archivo versionados (`app-v2.js`) en su lugar.
- **CloudFront también acelera contenido DINÁMICO** — incluso las solicitudes no cacheables se benefician de viajar por la red de AWS desde el borde hasta el origen. No descartes CloudFront solo porque el contenido no sea estático.

**Bloquear el bucket: OAC.** Si los usuarios pueden acceder directamente a tu bucket de S3, evaden CloudFront (y tu caché, y tu muro de pago). **OAC (Origin Access Control)** hace que el bucket sea privado y concede únicamente a CloudFront el permiso para leerlo.

**LA trampa:** *"el contenido de S3 debe ser accesible ÚNICAMENTE a través de CloudFront"* → **OAC**. Verás **OAI (Origin Access Identity)** como distractor — es el mecanismo **heredado (legacy)**; OAC es la respuesta moderna.

**Contenido de pago/privado:**

| Mecanismo | Alcance | Señal |
|---|---|---|
| **Signed URL** | **UN archivo** | "dar acceso a un cliente a un único video/archivo" |
| **Signed Cookies** | **MUCHOS archivos** | "los suscriptores pueden acceder a toda la biblioteca premium" |

**Geo Restriction** = lista de permitidos o bloqueados de **países** enteros en el borde. Señal: *"acuerdos de licencia"*, *"bloquear usuarios del país X"*.

**LA trampa:** *"certificado SSL personalizado para una distribución de CloudFront"* → el certificado de ACM **debe estar en `us-east-1`**, sin importar dónde viva todo lo demás. Punto gratis en el examen.

**Field-level encryption** = cifra campos específicos sensibles de un formulario (número de tarjeta de crédito) **en el borde**, de modo que solo tu aplicación final — ni siquiera tu infraestructura intermedia de origen — pueda descifrarlos.

## Global Accelerator

- Te da **2 direcciones IP anycast estáticas** — las mismas dos IPs funcionan en todo el mundo y **nunca cambian**. Anycast significa que internet enruta automáticamente a cada usuario hacia la Edge Location de AWS *más cercana* que anuncia esas IPs. **IPs estáticas = la respuesta de listas blancas (whitelisting)**: cuando el equipo de firewall de un cliente exige IPs fijas para permitir el paso, CloudFront (miles de IPs edge cambiantes) no sirve; Global Accelerator sí.
- Maneja **CUALQUIER tráfico TCP o UDP** — no solo HTTP. Palabras señal: **videojuegos (¡UDP!), VoIP, IoT, MQTT**.
- **Sin caché, nunca.** Global Accelerator es una carretera, no un almacén.
- **Failover instantáneo (~30 segundos)**: Global Accelerator está **en la ruta de las solicitudes** y realiza health checks sobre tus endpoints, así que cuando cae una Region redirige el tráfico de inmediato — **sin retraso de caché DNS**, porque los clientes siguen usando las mismas dos IPs todo el tiempo. Esto resuelve exactamente la debilidad del failover de Route 53 (clientes que cachean respuestas DNS viejas).

## LA tabla comparativa

| | **CloudFront** | **Global Accelerator** |
|---|---|---|
| Estrategia | Acercar contenido (caché) | Acelerar el viaje (backbone) |
| Protocolo | HTTP/HTTPS | **Cualquier TCP/UDP** |
| Caché | **Sí** — ese es su objetivo | **No** — nunca |
| IPs estáticas | No (muchas IPs edge cambiantes) | **Sí — 2 IPs anycast estáticas** |
| Failover | n/a (existe origin failover, pero) | **En la ruta, ~30 s, sin retraso DNS** |
| Casos de uso | Sitios web, video, APIs, descargas | Videojuegos, VoIP, IoT, listas blancas, failover multirregión instantáneo |

## La trampa triangular de dirección y protocolo

Al examen le encanta este triángulo — lee la **dirección y el protocolo** del tráfico:

```
Global users DOWNLOAD/view content (HTTP)   → CloudFront
Global users UPLOAD to an S3 bucket         → S3 Transfer Acceleration
Global users use a TCP/UDP app (non-HTTP)   → Global Accelerator
```

(S3 Transfer Acceleration usa la misma red de borde, pero para **cargas hacia S3** — "usuarios en todo el mundo suben archivos grandes a un bucket central" es su frase exacta.)

### Dos funciones de CloudFront fáciles de pasar por alto (lecciones de exámenes de práctica)

- **Origin group** = un par de **origen primario + secundario**: cuando el primario devuelve errores, CloudFront **reintenta automáticamente contra el secundario**. LA respuesta a "configurar CloudFront para alta disponibilidad / origin failover". (Geo Restriction al lado es el gemelo falso — eso bloquea países, no da alta disponibilidad.)
- **Price class** = qué **Edge Locations** usa tu distribución (todas = mejor latencia, menos = más barato). Es un **control de costos** — no tiene nada que ver con el enrutamiento hacia orígenes. "Reducir costos de CloudFront, tolerar mayor latencia en algunas regiones" → Price Class.

## Patrones de preguntas

> *"Servir un sitio web estático a usuarios en todo el mundo con baja latencia; el bucket de S3 no debe ser públicamente accesible"* → **CloudFront + origen S3 + OAC** (cachear en el borde, bloquear el bucket solo para CloudFront).

> *"Los suscriptores de pago deben poder reproducir cualquier video del catálogo premium"* → **Signed Cookies** (MUCHOS archivos = cookies; UN archivo = Signed URL).

> *"Enviar a un cliente un enlace para descargar un único informe"* → **Signed URL** (un archivo, una URL).

> *"Un juego multijugador sobre UDP tiene alta latencia para jugadores globales"* → **Global Accelerator** (UDP descarta CloudFront al instante).

> *"Los firewalls de clientes empresariales exigen un pequeño conjunto de direcciones IP FIJAS para poner en lista blanca"* → **Global Accelerator** (2 IPs anycast estáticas — el único servicio global que ofrece esto).

> *"Una app multirregión necesita failover en segundos, sin esperar a las cachés DNS"* → **Global Accelerator** (health checks en la ruta, mismas IPs antes y después).

> *"Las licencias prohíben transmitir el contenido en ciertos países"* → **CloudFront Geo Restriction** (bloqueo a nivel de país en el borde).

> *"Reducir la carga en el servidor de origen detrás de CloudFront"* → **Aumentar el TTL / mejorar la tasa de aciertos de caché (cache hit ratio)** (más aciertos en el borde = menos peticiones al origen).

> *"Usuarios alrededor del mundo suben archivos grandes a un solo bucket de S3 y las cargas son lentas"* → **S3 Transfer Acceleration** (dirección de CARGA — no CloudFront).

> *"Adjuntar un certificado de dominio personalizado a una distribución de CloudFront"* → **Certificado de ACM en `us-east-1`** (siempre, sin importar la Region de tu aplicación).

## Tarjeta de bolsillo

| Palabra clave en la pregunta | Respuesta |
|---|---|
| contenido estático global, baja latencia | **CloudFront** |
| "S3 solo vía CloudFront", bucket privado | **OAC** (OAI = distractor heredado) |
| un archivo de pago | **Signed URL** |
| toda una biblioteca de pago | **Signed Cookies** |
| bloquear/permitir países | **Geo Restriction** |
| certificado personalizado de CloudFront | **ACM en `us-east-1`** |
| cifrar un campo sensible de extremo a extremo | Field-level encryption |
| reducir carga en el origen | Mayor TTL / mejor caché |
| forzar actualización de archivos en caché | Invalidation (`/*`, cuesta dinero) |
| UDP / videojuegos / VoIP / no HTTP | **Global Accelerator** |
| IPs fijas para lista blanca (whitelisting) | **Global Accelerator** (2 IPs anycast) |
| failover instantáneo, sin retraso de caché DNS | **Global Accelerator** |
| CARGAS globales hacia S3 | **S3 Transfer Acceleration** |

Ambos servicios existen para acercar a los usuarios a tus datos más rápido — pero los datos en sí suelen vivir en una base de datos, y cómo hacer que *esa* base de datos sea rápida y resistente a fallos es el tema de la Sección 9: RDS y Aurora.
