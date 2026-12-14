# Sección 16: API Gateway

## La idea

API Gateway es la **recepción de un edificio de oficinas muy concurrido**. Nadie camina directamente hasta los escritorios de tus ingenieros (tus funciones Lambda, tus backends). Todos se registran primero en la recepción, donde la recepcionista los **dirige** al piso correcto (enrutamiento), **verifica su identificación** (autenticación), **detiene a la multitud** cuando el vestíbulo está lleno (throttling) y **anota cada visita en el libro de registro** (logging), todo *antes* de que tu código ejecute una sola línea.

Eso es API Gateway: un servicio totalmente administrado que se sitúa delante de tu backend y gestiona enrutamiento, autenticación, limitación de tasa (rate limiting), caché y monitoreo.

Graba a fuego la cadena serverless canónica —la arquitectura favorita del examen:

```
Client --> CloudFront --> API Gateway --> Lambda --> DynamoDB
```

El reflejo automático: **"sin servidores que administrar, pago por solicitud"** → esta cadena. Cuando una pregunta describe una API REST con cero administración de servidores, este es el esqueleto de la respuesta.

## Tres tipos de API

| Tipo | Personalidad | Funcionalidades | Frase disparadora |
|---|---|---|---|
| **REST API** | Buque insignia completo | **API keys, usage plans, caching, AWS WAF, validación de solicitudes** | Necesita cualquiera de esas funcionalidades |
| **HTTP API** | Minimalista, **~70 % más barata** | Proxy simple hacia Lambda/HTTP, autenticación **JWT** integrada, baja latencia | **"Menor costo"** para proxy simple hacia Lambda |
| **WebSocket API** | Conexión **bidireccional persistente** | El servidor puede enviar mensajes (push) a los clientes | **"Chat en tiempo real"**, "envío en vivo (live push)", paneles en vivo |

**LA trampa:** usage plans, API keys y caching son **exclusivos de REST API**. Si la pregunta los necesita, HTTP API es un distractor sin importar lo barata que sea.

## Tipos de endpoint (¿dónde vive?)

| Endpoint | Para | Nota |
|---|---|---|
| **Edge-Optimized** | **Clientes distribuidos globalmente** | Enrutado automáticamente a través de la red de borde de CloudFront (predeterminado) |
| **Regional** | Clientes en la **misma Region** | O cuando deseas acoplar **tu propia distribución de CloudFront** |
| **Private** | Acceso **solo desde VPC** | Accesible mediante un **Interface VPC Endpoint** — nunca toca internet |

## El trío de autenticación (pregunta garantizada)

Tres maneras de responder "¿quién está llamando?" —el examen TE HARÁ elegir una:

| Authorizer | Usar cuando el llamador es... | Mecanismo |
|---|---|---|
| **IAM / SigV4** | **Nativo de AWS**: servicios internos, roles de EC2, IAM Users | Solicitudes firmadas con credenciales de AWS (Signature Version 4) |
| **Cognito User Pool authorizer** | **Usuarios de la app que inician sesión** (cuentas de app móvil/web) | Cognito emite un **JWT** (JSON Web Token); el gateway lo valida con cero código personalizado |
| **Lambda Authorizer** | **Lógica personalizada**: proveedor de identidad de terceros, **tokens heredados o a medida**, reglas especiales | Tu función Lambda inspecciona el token y devuelve una política de IAM |

Truco mnemotécnico: **IAM = máquinas, Cognito = tus usuarios, Lambda Authorizer = cualquier cosa especial o externa.**

## Control de tráfico y rendimiento

- **Límite (throttle) predeterminado: 10,000 solicitudes/segundo** por cuenta y por Region. Si lo superas, los clientes reciben **HTTP 429 Too Many Requests** — "clientes recibiendo errores 429" → estás sufriendo throttling.
- **Usage Plans + API Keys** (solo REST): cuotas de solicitudes y niveles de tasa por cliente. Disparador: **"empresa SaaS vende acceso a su API en planes Basic/Pro"** → usage plans con API keys.
- **Caching**: el gateway almacena respuestas en caché (**TTL predeterminado de 300 segundos**), reduciendo la carga y latencia del backend. "Reducir llamadas que llegan al backend para solicitudes repetidas" → habilitar caching en API Gateway.

## Dos hechos mecánicos (puntos gratis)

1. **EL límite de tiempo de espera (timeout) de 29 segundos.** API Gateway espera un **máximo de 29 segundos** por el backend. AWS Lambda puede ejecutarse 15 minutos —**pero no detrás de API Gateway**. Este límite es **estricto; "aumentar el timeout" más allá de 29 s es imposible** — cualquier respuesta que lo sugiera es incorrecta. Los trabajos de larga duración pasan a ser **asíncronos**: devuelve **202 Accepted** de inmediato, entrega el trabajo a **SQS o Step Functions**, y deja que el cliente consulte el estado o reciba una notificación.

```
Client --> API GW --202--> (immediately)
              |
              +--> SQS --> Lambda/worker (takes 2 min, nobody's waiting)
```

2. **CORS (Cross-Origin Resource Sharing).** Cuando **JavaScript en el navegador desde un dominio** llama a tu API en otro dominio y es bloqueado con errores de origen cruzado (cross-origin) → **habilitar CORS** en API Gateway. Navegador + dominio cruzado + error JS = CORS, siempre.

## Patrones de preguntas

> *"Construir una REST API sin servidores que administrar, pagando solo por solicitud"* → **API Gateway + AWS Lambda + DynamoDB** (la cadena serverless canónica)
> *"Una empresa SaaS quiere ofrecer a sus clientes distintos límites de solicitudes de API según su plan de precios"* → **Usage Plans + API Keys** (solo REST API — niveles por cliente)
> *"Los usuarios de una aplicación móvil deben iniciar sesión antes de llamar a la API"* → **Cognito User Pool authorizer** (usuarios de app = JWTs de Cognito)
> *"Una empresa tiene un sistema propio/de terceros de tokens para autenticar llamadas a la API"* → **Lambda Authorizer** (lógica personalizada = tu Lambda decide)
> *"La forma más barata de exponer una función Lambda simple sobre HTTP con autenticación JWT"* → **HTTP API** (~70 % más barata, funcionalidades mínimas)
> *"Enviar actualizaciones en vivo a un panel en tiempo real / aplicación de chat"* → **WebSocket API** (conexión bidireccional persistente)
> *"La API debe ser accesible únicamente desde dentro de la VPC, nunca desde internet"* → **Endpoint Private + Interface VPC Endpoint**
> *"El proceso del backend tarda 2 minutos; las solicitudes de API Gateway expiran por timeout — solucionarlo"* → **Pasar a asíncrono: devolver 202 y encolar en SQS/Step Functions** (29 s es un límite estricto; no se puede aumentar)
> *"JavaScript en el navegador desde otro dominio queda bloqueado al llamar a la API"* → **Habilitar CORS** en API Gateway
> *"Los clientes reciben repentinamente errores HTTP 429"* → **Throttling** — aumentar el límite o agregar caching/usage plans

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| REST API serverless | API Gateway + AWS Lambda + DynamoDB |
| API keys / usage plans / caching / AWS WAF | REST API (únicamente) |
| Menor costo, proxy simple, JWT | HTTP API |
| Tiempo real / chat / envío en vivo | WebSocket API |
| Clientes globales | Endpoint Edge-Optimized |
| API solo dentro de la VPC | Endpoint Private (Interface VPC Endpoint) |
| Llamadores de servicios de AWS | Autenticación IAM / SigV4 |
| Usuarios de la app inician sesión | Cognito User Pool authorizer |
| Tokens personalizados/de terceros | Lambda Authorizer |
| Errores 429 | Throttling (predeterminado 10,000 req/s) |
| Backend > 29 segundos | Asíncrono: 202 + SQS/Step Functions |
| TTL predeterminado de caché | 300 segundos |
| Error de dominio cruzado en el navegador | Habilitar CORS |

Acabas de ver que la solución para backends lentos es "dejar el trabajo en una cola y seguir adelante" — esa cola, y toda la caja de herramientas de mensajería que la rodea, es la siguiente sección.
