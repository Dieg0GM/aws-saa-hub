# Sección 7: Route 53

## La idea

Escribes `www.example.com` en tu navegador. Tu computadora no tiene idea de qué significa eso — internet funciona con direcciones IP, no con nombres. Así que lo primero que ocurre, antes de que cargue un solo byte de tu sitio web, es una consulta: *"¿qué dirección IP es `example.com`?"*

**DNS (Domain Name System) es el directorio telefónico de internet.** Le das un nombre, te devuelve un número y ahí termina su trabajo. Route 53 es el servicio DNS de AWS — y lo más importante que debes entender sobre él es esto:

**Route 53 responde la pregunta y luego SE RETIRA. Nunca transporta tu tráfico.**

Compáralo con un balanceador de carga, que es un **portero parado en la ruta de cada solicitud** — cada paquete pasa a través de él, siempre. Route 53 se parece más a la recepcionista en el vestíbulo que te indica el edificio correcto y nunca te vuelve a ver.

Esa diferencia ubica a ambos servicios en **niveles de zoom distintos**:

```
        "Which SITE/REGION?"           "Which INSTANCE?"
              Route 53          →      Load Balancer (ELB)
           (phonebook —                  (doorman —
         out of the path)             in the path always)
```

- **Route 53 elige entre REGIONS o sitios** (`us-east-1` vs `eu-west-1`, primario vs DR).
- **ELB elige entre instancias** dentro de una Region.

Y como los clientes **almacenan en caché** las respuestas DNS (controlado por **TTL — Time To Live**, la configuración de "cuánto tiempo puedes recordar esta respuesta"), el failover de Route 53 es **lento** — los clientes siguen usando la IP antigua en caché hasta que el TTL expira. El failover de ELB es **instantáneo** porque el portero está en la ruta del tráfico y simplemente deja de enviar solicitudes a la instancia caída. Este único dato decide varias preguntas del examen.

El sándwich arquitectónico estándar que verás una y otra vez:

```
User → Route 53 → picks a REGION → ALB in that region → picks an INSTANCE
        (DNS)                        (load balancer)
```

## Tipos de registros

| Registro | Mapea | Notas |
|---|---|---|
| **A** | nombre → dirección IPv4 | El pan de cada día |
| **AAAA** | nombre → dirección IPv6 | "Cuádruple A" = IPv6 |
| **CNAME** | nombre → **otro nombre** | **NO PUEDE existir en la raíz/ápice (root/apex)** (`example.com` directamente) — solo en subdominios como `www.example.com` |
| **Alias** | nombre → **recurso de AWS** | Extensión de AWS. **FUNCIONA en el ápice**, las consultas son **gratuitas** y **rastrea automáticamente las IPs cambiantes del recurso** |

Los registros Alias apuntan a ALBs, distribuciones de CloudFront, sitios web estáticos en S3, API Gateway y más. Los recursos de AWS como los ALBs tienen IPs que cambian constantemente, por lo que nunca puedes fijar un registro A directo a uno.

**LA trampa:** *"apuntar el dominio raíz `example.com` a un ALB"* → **registro Alias, nunca CNAME** (CNAME es ilegal en el ápice) **y nunca un registro A común** (las IPs del ALB cambian). Dominio raíz + recurso de AWS = **Alias**. Siempre.

## Hosted Zones

Una **Hosted Zone** es un contenedor para todos los registros DNS de un dominio.

- **Public Hosted Zone** — responde consultas de todo internet.
- **Private Hosted Zone** — responde consultas **únicamente desde dentro de las VPCs a las que la adjuntas**. Así es como obtienes nombres DNS internos como `db.internal.company.com` que resuelven solo dentro de tu red. Señal de examen: *"nombres DNS resolubles únicamente dentro de la VPC"* → Private Hosted Zone.

## Políticas de enrutamiento (Routing policies)

Este es el corazón del material de Route 53 en el examen. Aprende las **frases señal**:

| Política | Qué hace | Frase señal de examen |
|---|---|---|
| **Simple** | Un registro, una respuesta, sin health checks | La opción por defecto; rara vez es la respuesta |
| **Weighted** | Divide el tráfico según el porcentaje que asignes | *"prueba A/B"*, *"enviar 10% a la nueva versión"* — **canary** |
| **Latency** | Responde con la Region que sea **más rápida para ese usuario** | *"mejor rendimiento para usuarios globales"*, *"menor latencia"* |
| **Failover** | Primario + secundario; conmuta cuando falla el **health check** | *"activo-pasivo (active-passive)"*, *"sitio de disaster recovery"* |
| **Geolocation** | Enruta según **dónde ESTÁ el usuario** — una regla estricta | *"los usuarios de la UE deben ser atendidos desde la UE"* (cumplimiento), sitios por idioma. **Necesita un registro Default** para ubicaciones sin coincidencia |
| **Geoproximity** | Traza un límite geográfico entre **TUS recursos**, ajustable con un control de **BIAS** | *"desplazar/aumentar gradualmente la proporción de tráfico hacia una Region"*, la palabra literal **"bias"** |
| **Multi-Value** | Devuelve **hasta 8 respuestas saludables** a la vez | *"balanceo de carga simple mediante DNS"* — un balanceador de carga básico |

**Latency vs Geolocation** — el par clásico de confusión:
- **Latency** = una decisión de **rendimiento**. "¿Qué es MÁS RÁPIDO para este usuario?" (Un usuario en Londres podría ser atendido desde `us-east-1` si eso es realmente más rápido en ese momento.)
- **Geolocation** = una **REGLA legal o de contenido**. "Los usuarios en Alemania reciben el sitio en alemán, punto." La ubicación es la regla, no la velocidad.

Pregúntate: ¿al escenario le importa la *velocidad* o *dónde está físicamente el usuario*? Velocidad → Latency. Regla → Geolocation.

**La etiqueta distintiva de Geoproximity:** si la pregunta dice **"bias"** o habla de **ampliar la cuota de tráfico de una Region** girando un ajuste, eso es Geoproximity. Geolocation no tiene ajuste; Geoproximity gira en torno al ajuste.

## Health checks

Los health checks de Route 53 los ejecuta una flota de **verificadores globales (global checkers)** distribuidos por internet. Eso crea una limitación famosa:

**Los verificadores globales viven en el internet público — NO PUEDEN ver endpoints privados** (instancias en Subnets privadas, IPs privadas). La solución: crea una **alarma de CloudWatch** que monitoree el recurso privado y luego crea un health check de Route 53 **basado en esa alarma**.

**LA trampa:** *"hacer health check a un endpoint privado"* → los verificadores globales no pueden alcanzarlo → **health check basado en alarma de CloudWatch**.

También puedes construir **health checks calculados (calculated health checks)** — combinar hasta 256 comprobaciones hijas con lógica AND/OR/NOT en una sola comprobación padre ("saludable solo si al menos 3 de 5 hijos están saludables").

## Failover: quién maneja qué

| Nivel de fallo | Quién lo corrige | Velocidad |
|---|---|---|
| Muere una instancia en una Region | **ELB** deja de enrutar hacia ella | Instantáneo (en la ruta) |
| Muere toda una Region/sitio | Política **Failover** de **Route 53** | Algo lento (caché DNS TTL) |

Un corolario útil: si tu diseño de DR es **una sola instancia por Region**, no hay nada que un ELB balancee — Route 53 Failover apuntando directamente a las instancias es suficiente, y puedes **omitir el ELB por completo** (ahorra dinero; al examen le gusta esto).

## Patrones de preguntas

> *"Apuntar el dominio ápice/raíz `example.com` a un Application Load Balancer"* → **Registro Alias** (CNAME está prohibido en el ápice; Alias es la respuesta de AWS, gratuita y con rastreo automático).

> *"Configuración activo-pasivo: enviar tráfico a la Region de respaldo solo cuando falle la primaria"* → **Política de enrutamiento Failover + health check** ("activo-pasivo" es la pista definitiva).

> *"Probar una nueva versión de la aplicación enviando el 10% de los usuarios hacia ella"* → **Enrutamiento Weighted** (canary = porcentajes = pesos).

> *"Los usuarios en Alemania deben ver el sitio en idioma alemán"* → **Geolocation** (la ubicación del usuario es una REGLA, no una elección de rendimiento — y no olvides el registro Default).

> *"Atender a usuarios globales con el mejor rendimiento posible"* → **Enrutamiento Latency** ("más rápido" = latencia).

> *"Aumentar gradualmente la proporción de tráfico que va a la nueva Region"* → **Geoproximity con bias** ("desplazar cuota de tráfico" / "bias" es el sello de Geoproximity).

> *"Hacer health check a un endpoint que tiene una IP privada dentro de una VPC"* → **Health check basado en alarma de CloudWatch** (los verificadores globales no pueden ver dentro de tu VPC).

> *"Devolver varias IPs saludables y dejar que los clientes elijan, sin un balanceador de carga"* → **Enrutamiento Multi-Value Answer** (hasta 8 registros saludables).

> *"Una app multirregión necesita failover casi INSTANTÁNEO; los retrasos de caché DNS son inaceptables"* → **Global Accelerator en lugar de Route 53** (algo que está en la ruta de las solicitudes supera al directorio telefónico cuando los clientes guardan en caché respuestas viejas).

## Tarjeta de bolsillo

| Palabra clave en la pregunta | Respuesta |
|---|---|
| Dominio raíz/ápice → ALB/CloudFront/S3 | **Registro Alias** |
| nombre → nombre, NO en el ápice | CNAME |
| "prueba A/B", "10% canary" | **Weighted** |
| "mejor rendimiento", "menor latencia" | **Latency** |
| "activo-pasivo", "sitio de DR" | **Failover** + health check |
| "usuarios en país X reciben contenido X", cumplimiento | **Geolocation** (+ registro Default) |
| "bias", "desplazar proporción de tráfico entre Regions" | **Geoproximity** |
| hasta 8 respuestas saludables, LB a nivel DNS | **Multi-Value** |
| DNS solo dentro de una VPC | **Private Hosted Zone** |
| health check de un endpoint privado | **Health check basado en alarma de CloudWatch** |
| combinar muchos health checks | Calculated health check |
| failover multirregión instantáneo, sin retraso DNS | **Global Accelerator** |

Route 53 entrega direcciones y se hace a un lado — pero cuando el examen exige failover global *instantáneo* con IPs fijas, necesitas algo que permanezca en la ruta del tráfico, que es exactamente donde entra Global Accelerator en la Sección 8.
