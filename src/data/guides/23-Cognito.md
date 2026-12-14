# Sección 23: Cognito

## La idea

Tu aplicación móvil tiene un millón de *clientes* — no empleados, sino clientes. Necesitan registrarse, iniciar sesión, quizá con Google o Facebook, y luego... subir fotos a S3. Acaban de aparecer dos problemas muy distintos: **«¿quién eres?»** y **«¿qué recursos de AWS tienes permiso para tocar?»**. Amazon Cognito resuelve ambos con dos componentes deliberadamente diferentes.

Aquí tienes la analogía que sostiene toda la sección: piensa en un edificio de oficinas. En la recepción hay una **casilla de inicio de sesión** — demuestras quién eres y recibes un **gafete de visitante** (eso es el **User Pool**, y el gafete es un **token JWT**). Pero el gafete por sí solo no abre puertas. Lo llevas al **mostrador de intercambio**, que cambia tu gafete por una **tarjeta magnética física** que sí abre salas específicas (eso es el **Identity Pool**, y la tarjeta magnética es un conjunto de **credenciales temporales de AWS**).

Aclaración de jerga antes de profundizar:
- **JWT** = JSON Web Token — una cadena firmada que demuestra «este usuario se autenticó y esta es su identidad».
- **STS** = AWS Security Token Service — el servicio que emite credenciales de AWS de corta duración.
- **IdP** = Identity Provider — cualquier proveedor que respalde una identidad (Google, Facebook, un servidor SAML corporativo).

### La distinción central (LO que debes saber)

| | **User Pools** | **Identity Pools** |
|---|---|---|
| Pregunta que responde | **AUTENTICACIÓN** — *¿quién eres?* | **AUTORIZACIÓN para AWS** — *¿qué recursos de AWS puedes tocar?* |
| Qué es | Un **directorio de usuarios**: registro, inicio de sesión, restablecimiento de contraseñas | Un **mostrador de intercambio de credenciales** |
| Qué devuelve | **Tokens JWT** | **Credenciales temporales de AWS** (mediante **STS**) |
| Extras | **Hosted UI** (páginas de login preconstruidas), **MFA**, **social login** (Google/Facebook/Apple), IdPs empresariales **SAML** | **Acceso de invitados / no autenticado**, permisos IAM granulares por usuario |
| Se conecta a | **API Gateway** y **ALB** como **authorizer** | S3, DynamoDB, cualquier API de AWS — directamente desde la app |

**LA trampa:** el examen dice *«los usuarios necesitan acceder a S3 directamente desde la aplicación móvil»* y ofrece «Cognito User Pools» como respuesta tentadora. Un JWT no puede invocar S3 — **solo las credenciales de AWS pueden hacerlo**. Acceso directo a recursos de AWS → **Identity Pools**.

### El flujo clásico (dibújalo en tu mente)

```
 User logs in (email / Google / SAML)
        │
        ▼
 ┌─────────────┐   JWT token   ┌───────────────┐   swap via STS   ┌──────────────────┐
 │  User Pool   │ ────────────▶ │ Identity Pool │ ───────────────▶ │ Temp AWS creds    │
 │ (login box)  │               │ (exchange desk)│                  │ (access key etc.) │
 └─────────────┘               └───────────────┘                  └──────────────────┘
                                                                          │
                                                                          ▼
                                                        App calls S3 / DynamoDB DIRECTLY
```

Observa que el Identity Pool es flexible respecto a lo que acepta: tokens de un **User Pool**, directamente de **proveedores sociales** o de **SAML** — es un mostrador de intercambio para *cualquier* gafete reconocido.

### Los detalles clave que dan puntos en el examen

- **Authorizers**: un **Cognito User Pool authorizer en API Gateway** valida el JWT antes de que tu backend llegue a ejecutarse — «autenticar usuarios de API sin escribir código de autenticación» → User Pool authorizer. ALB también puede autenticar a través de Cognito antes de reenviar solicitudes.
- **Acceso de invitados (Guest access)**: Identity Pools admite **identidades no autenticadas** — «permitir que los usuarios exploren contenido *antes* de registrarse» → acceso de invitados de Identity Pool.
- **Permisos por usuario con variables de política (policy variables)**: una IAM Policy adjunta mediante el Identity Pool puede usar `${cognito-identity.amazonaws.com:sub}` para que cada usuario solo acceda a `s3://bucket/${su-propio-id}/*`. **«Cada usuario accede únicamente a su propia carpeta»** → Identity Pool + **IAM policy variables**. Una sola política, un millón de usuarios, cero configuración por usuario.

### Cognito vs IAM Identity Center — no mezcles las audiencias

**LA trampa:** *«los empleados necesitan inicio de sesión único (SSO) en cuentas de AWS»* → esa es tu **fuerza laboral**, y la respuesta es **IAM Identity Center** (el sucesor de AWS SSO), *no* Cognito. La regla:

- **Clientes de tu aplicación** (millones de usuarios externos) → **Cognito**
- **Empleados / fuerza laboral** que inician sesión en cuentas de AWS y aplicaciones corporativas → **IAM Identity Center**

Si las personas de la pregunta reciben un sueldo de la empresa, Cognito es la respuesta incorrecta.

## Patrones de preguntas

> *"Una app móvil necesita registro de usuarios, inicio de sesión y acceso con Google y Facebook"* → **Cognito User Pools** (directorio + social login + hosted UI).

> *"Los usuarios autenticados de la app deben subir archivos directamente a S3 desde el dispositivo"* → **Cognito Identity Pools** (JWT → STS → credenciales temporales de AWS; solo las credenciales pueden invocar S3).

> *"Permitir que los usuarios exploren contenido limitado sin crear una cuenta"* → **Acceso no autenticado (guest) de Identity Pool**.

> *"Autenticar usuarios de una API REST en API Gateway sin código personalizado"* → **Cognito User Pool authorizer** (API Gateway valida el JWT por ti).

> *"Cada usuario solo puede leer y escribir objetos en su propio prefijo de S3"* → **Identity Pool + IAM policy variables** (`${cognito-identity...:sub}` acota una política por usuario).

> *"Los empleados de la empresa necesitan acceso SSO a múltiples cuentas de AWS"* → **IAM Identity Center, NO Cognito** (fuerza laboral = Identity Center; clientes = Cognito).

> *"Los clientes empresariales deben iniciar sesión en tu aplicación SaaS con su proveedor de identidad SAML corporativo"* → **User Pools con federación SAML** (sigue siendo autenticación — sigue siendo la casilla de inicio de sesión).

> *"Agregar MFA a los inicios de sesión de los clientes de tu aplicación"* → **User Pools** (MFA vive donde vive la autenticación).

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Registro / inicio de sesión / directorio de usuarios | User Pools |
| Tokens JWT | User Pools |
| Social login (Google/Facebook/Apple), SAML | User Pools (federación) |
| Hosted UI, MFA | User Pools |
| Authorizer de API Gateway / ALB | User Pool authorizer |
| Credenciales temporales de AWS para usuarios de la app | Identity Pools (mediante STS) |
| Acceso directo de la app a S3/DynamoDB | Identity Pools |
| Acceso de invitados / no autenticado | Identity Pools |
| Cada usuario solo en su propia carpeta | Identity Pool + IAM policy variables |
| SSO de empleados a cuentas de AWS | IAM Identity Center (nunca Cognito) |
| Regla nemotécnica | User Pool = casilla de login (JWT); Identity Pool = mostrador de intercambio (credenciales) |

Cognito gestiona a los *clientes* de tu aplicación — pero cuando las identidades viven en un Active Directory corporativo, entras en el territorio de la siguiente sección: Directory Service.
