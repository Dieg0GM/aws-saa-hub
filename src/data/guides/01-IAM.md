# Sección 1: IAM — Identity and Access Management

## La idea

Cada acción que ocurre en AWS — lanzar un servidor, leer un archivo, eliminar una base de datos — empieza con las mismas dos preguntas: **¿quién eres?** y **¿tienes permiso para hacer eso?** IAM (Identity and Access Management) es el servicio que responde ambas. Es la puerta de entrada, el verificador de identidad y el reglamento, todo en uno — y además es **gratuito** y **global** (no está atado a ninguna Region).

Esta es la analogía que te acompañará durante toda esta sección: **AWS es un edificio de oficinas gigante.** IAM entrega las credenciales. Un **IAM User** es una credencial permanente de empleado con tu nombre. Un **IAM Group** es un departamento — todos los integrantes de "Desarrolladores" obtienen lo que el departamento tiene permitido. Un **IAM Role** es un **traje temporal**: un chaleco de visitante que cualquiera (una persona, un servidor, otra empresa) puede ponerse durante un rato, adquirir sus poderes y luego quitárselo. Y las **IAM Policies** son las reglas escritas en la pared que indican qué credenciales abren qué puertas.

Esa idea del "traje temporal" es el concepto más evaluado en IAM en todo el examen, así que empecemos por ahí.

## IAM Users, IAM Groups e IAM Roles

| Identidad | Qué es | Cuándo usarla |
|---|---|---|
| **IAM User** | Identidad permanente para una persona (o una aplicación heredada), con contraseña y/o claves de acceso de larga duración | Una persona específica que necesita acceso a AWS |
| **IAM Group** | Un conjunto de usuarios que comparten políticas. Los grupos contienen **solo usuarios** — nunca otros grupos ni roles | Gestionar permisos por equipo, no por persona |
| **IAM Role** | Una identidad con permisos pero **sin contraseña y sin claves permanentes**. Se *asume* — te lo pones como un traje — y entrega **credenciales temporales** | Servicios, acceso entre cuentas (cross-account), usuarios federados |

**La regla de oro: nunca pongas claves de acceso de larga duración en recursos de cómputo.** Si una instancia EC2 necesita leer desde Amazon S3, NO creas un IAM User, generas claves de acceso y las pegas en un archivo de configuración en el servidor. Las claves en un servidor pueden filtrarse, nunca rotan por sí solas y aparecen en todas las preguntas de examen del tipo "¿qué está mal en esta arquitectura?". En su lugar:

- **EC2 → adjunta un instance role** (entregado mediante un *instance profile*). La instancia obtiene credenciales temporales que rotan automáticamente desde sus metadatos — ninguna clave toca jamás el disco.
- **AWS Lambda → execution role.** La misma idea: la función asume un rol cada vez que se ejecuta.
- **Tareas de ECS → task role.** Otra vez el mismo patrón.

**LA trampa:** cualquier opción de respuesta que diga *"almacenar claves de acceso en la instancia / en la AMI / en variables de entorno / en el código"* es incorrecta. La respuesta correcta es siempre **el rol**. Si el examen dice "se encontraron credenciales codificadas de forma rígida (hardcoded) en una aplicación en EC2" — la solución es *adjuntar un IAM Role a la instancia*.

## Anatomía del JSON de una política

Una política es un documento JSON. No necesitas escribir una en el examen, pero debes ser capaz de *leerla*. Cuatro partes fundamentales:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "AllowReadReports",
    "Effect": "Allow",
    "Action": ["s3:GetObject", "s3:ListBucket"],
    "Resource": "arn:aws:s3:::finance-reports/*",
    "Condition": {
      "Bool": { "aws:MultiFactorAuthPresent": "true" }
    }
  }]
}
```

- **Effect** — `Allow` o `Deny`. Eso es todo, dos valores.
- **Action** — qué llamadas a la API (`s3:GetObject`, `ec2:*`...). Prefijo del servicio + verbo.
- **Resource** — qué recursos, identificados por su **ARN** (Amazon Resource Name — la cadena de identificación única global de AWS para cada objeto que gestiona).
- **Condition** — cláusulas opcionales de "solo si": solo con MFA, solo desde este rango de IP, solo mediante HTTPS.

Las políticas basadas en recursos (resource-based policies, que veremos a continuación) añaden un campo **Principal** — *a quién* se aplica la declaración — porque la política no está adjunta a una identidad, así que debe nombrar una.

## Cómo decide AWS si es sí o no

Memoriza esta lógica de evaluación — vale varias preguntas de examen:

1. **Por defecto existe denegación implícita (implicit deny).** Nada está permitido hasta que algo lo permita.
2. Un **Allow** en una política aplicable abre la puerta.
3. Un **Deny explícito SIEMPRE gana.** Por encima de cualquier Allow, en cualquier lugar, sin excepciones, punto final.

Y para que una solicitud tenga éxito, debe pasar por **todas las compuertas aplicables**:

```
Request ──► SCP (org ceiling) ──► Resource policy ──► Permission
            allows?               allows?*             boundary allows?
                                                          │
                                              Identity policy allows? ──► ✔ Allowed
   any explicit DENY anywhere ─────────────────────────────────────────► ✘ Denied
```

*(Letra pequeña que no necesitas para el examen: dentro de la misma cuenta, un Allow en una política basada en recursos por sí solo puede bastar. El patrón que SÍ necesitas: un SCP o un Deny explícito bloquea todo lo que viene después.)*

**LA trampa:** *"La política de un usuario dice claramente Allow, pero la acción falla."* La respuesta es siempre una de estas: **un Deny explícito en algún lugar**, **un SCP en la cuenta** (muy común cuando la pregunta menciona AWS Organizations) o un **Permission Boundary** que recorta la política de identidad. Allow + Deny = Deny. Siempre.

## Tabla de tipos de políticas

| Tipo de política | Adjunta a | Qué hace |
|---|---|---|
| **Basada en identidad (Identity-based)** | IAM User, IAM Group o IAM Role | El clásico "qué puede hacer esta identidad" |
| **Basada en recursos (Resource-based)** | El recurso en sí (bucket policy de S3, queue policy de SQS...) | "Quién puede tocarme a *mí*" — tiene un campo `Principal`, habilita permisos entre cuentas |
| **Permission Boundary** | Un usuario o rol | Un **techo máximo** para esa única identidad. No otorga nada por sí mismo — permisos efectivos = política de identidad ∩ boundary |
| **SCP** (Service Control Policy) | Cuentas/OUs en **AWS Organizations** | Un **techo para toda la organización**. No otorga nada; limita a todos en la cuenta — **incluido el usuario root de la cuenta** |
| **Política de sesión (Session policy)** | Se pasa al asumir un rol | Reduce aún más los permisos de esa única sesión |
| **ACL** (Access Control List) | Buckets/objetos de S3 | Mecanismo **heredado** exclusivo de S3. No puede usar condiciones JSON y **no puede otorgar permisos a usuarios de su propia cuenta** — AWS recomienda evitarlo y usar bucket policies. No confundir con **Network ACLs** (un firewall de Subnet en VPC — totalmente distinto) |

Techos vs concesiones, en una línea: **Permission Boundary = techo para una identidad; SCP = techo para toda una cuenta; ninguno otorga permisos por sí mismo.**

Escenario de examen para Permission Boundaries: *"Los desarrolladores pueden crear sus propios IAM Roles, pero nunca deben poder crear roles más poderosos que X"* → **Permission Boundaries** (exigirlos en cada rol que creen).

## STS y roles: cómo se pone el traje

**STS (Security Token Service)** es el mostrador de guardarropa que entrega los trajes. Cuando algo llama a **`sts:AssumeRole`**, STS devuelve **credenciales temporales** — una clave de acceso, una clave secreta y un token de sesión — válidas por un tiempo limitado (de 15 minutos a 12 horas, **1 hora por defecto**), tras lo cual expiran por sí solas. Temporales, con expiración automática, nada que rotar ni filtrar a largo plazo: por eso los roles superan a los usuarios en todo lo automatizado.

Todo rol tiene DOS políticas, y al examen le encanta esto:

- **Política de permisos (Permissions policy)** — qué te permite hacer el traje.
- **Política de confianza (Trust policy)** — **quién tiene permiso para ponerse el traje.** Es una política basada en recursos en el propio rol que nombra al principal de confianza (un servicio como `ec2.amazonaws.com`, otra cuenta, un proveedor SAML).

**LA trampa:** *"El rol tiene los permisos correctos pero el usuario/servicio no puede asumirlo"* → revisa la **trust policy**. Los permisos dicen qué puede hacer el rol; la confianza dice quién puede usarlo.

## Acceso entre cuentas (Cross-account access)

Los auditores de la Empresa A necesitan leer el bucket de S3 de la Empresa B. La receta canónica:

1. **La Cuenta B (el destino)** crea un rol con los permisos necesarios.
2. B configura la **trust policy** del rol para confiar en la Cuenta A (y puede exigir MFA o un `ExternalId` — una cadena secreta acordada con terceros para bloquear el problema del "confused deputy").
3. **Los usuarios de la Cuenta A** reciben permiso para llamar a `sts:AssumeRole` sobre el ARN de ese rol.
4. Lo asumen, obtienen credenciales temporales, hacen el trabajo y las credenciales expiran.

Sin contraseñas compartidas, sin usuarios duplicados, sin claves enviadas por correo. *"Dar acceso a otra cuenta de AWS"* → **rol cross-account + trust policy**, prácticamente siempre.

## IAM Identity Center (el servicio anteriormente conocido como AWS SSO)

¿Una persona, doce cuentas de AWS, doce contraseñas? No. **IAM Identity Center** brinda a tu fuerza laboral **inicio de sesión único (SSO): un solo acceso, un portal y entrada a múltiples cuentas de AWS** (además de aplicaciones empresariales) — por debajo simplemente asume roles en cada cuenta por ti.

También **federa**: conecta tu proveedor de identidad corporativo existente — **Okta, Azure AD / Microsoft Entra ID o Active Directory on-premises** — mediante **SAML 2.0** (Security Assertion Markup Language, el protocolo estándar en XML que permite a un sistema garantizar "sí, esta es Alice" ante otro). Los empleados mantienen su contraseña corporativa; AWS nunca la almacena; si alguien deja la empresa, lo deshabilitas una vez en el IdP y todas las puertas de AWS se cierran.

**Decodificación de señales:** *"los empleados ya tienen credenciales de Active Directory / Okta y no deben recibir IAM Users separados"* o *"inicio de sesión único en muchas cuentas de AWS"* → **IAM Identity Center**. (Para federar *clientes de una aplicación* — iniciar sesión con Google/Facebook — eso es **Amazon Cognito**, un tema diferente.)

## MFA y la cuenta root

**MFA (autenticación multifactor)** = contraseña *más* un segundo factor (app autenticadora, llave de hardware). Las políticas pueden exigirlo mediante la clave de condición **`aws:MultiFactorAuthPresent`** — por ejemplo, denegar `s3:DeleteObject` a menos que sea `true`. *"Exigir MFA para acciones destructivas/sensibles"* → esa clave de condición.

La **cuenta root** (el correo con el que creaste la cuenta) puede hacer absolutamente todo y no puede restringirse con IAM Policies (solo un SCP puede limitarla, y nunca en la cuenta de gestión de la organización). Buenas prácticas evaluadas literalmente en el examen:

- **Habilitar MFA en root** de inmediato.
- **Eliminar las claves de acceso de root** (nunca crearlas).
- **No usar root para el trabajo diario** — crea en su lugar una identidad IAM administradora.
- Usar root solo para el puñado de tareas exclusivas de root (cerrar la cuenta, cambiar planes de soporte...).

Dos herramientas rápidas que merecen una tarjeta: **IAM Access Analyzer** detecta recursos compartidos con entidades externas; **credentials report / access advisor** muestran usuarios obsoletos y permisos sin usar (las respuestas de "limpieza de mínimo privilegio").

## Patrones de preguntas

> *"Una aplicación en EC2 necesita escribir en DynamoDB. ¿Cuál es la forma MÁS segura de proporcionar credenciales?"* → **IAM Role adjunto a la instancia (instance profile)** — nunca claves de acceso en el servidor.

> *"Una función de AWS Lambda debe leer de un bucket de S3. ¿Cómo debe autenticarse?"* → **Lambda execution role** con permisos de lectura de S3 — el mismo patrón de traje, versión serverless.

> *"Usuarios de la Cuenta A necesitan acceso temporal a recursos en la Cuenta B."* → **Crear un rol en la Cuenta B con una trust policy que confíe en la Cuenta A; los usuarios llaman a AssumeRole mediante STS** — "temporal" + "otra cuenta" = rol cross-account.

> *"La política de identidad de un usuario permite s3:PutObject, pero las cargas fallan con Access Denied."* → **Busca un Deny explícito — bucket policy, SCP o Permission Boundary** — un Deny explícito siempre vence a un Allow.

> *"Una acción funciona en una cuenta independiente pero falla en una cuenta dentro de AWS Organizations."* → **Una Service Control Policy (SCP) la está bloqueando** — "Organizations" es la pista.

> *"Los desarrolladores pueden crear IAM Roles para sus aplicaciones, pero seguridad quiere garantizar que esos roles nunca superen un conjunto definido de permisos."* → **Permission Boundaries** — "permisos máximos" / "no puede superar" es la señal.

> *"5,000 empleados con credenciales existentes de Active Directory necesitan acceso a múltiples cuentas de AWS sin crear IAM Users."* → **IAM Identity Center con federación SAML hacia AD** — "directorio corporativo existente" + "múltiples cuentas" + "sin IAM Users".

> *"Una aplicación necesita credenciales de corta duración que expiren automáticamente."* → **STS AssumeRole** — "credenciales temporales/de corta duración" es literalmente el producto de STS.

> *"Exigir que los usuarios solo puedan terminar instancias EC2 si iniciaron sesión con MFA."* → **Condición en la política con `aws:MultiFactorAuthPresent`** — acción sensible + MFA = esa clave de condición.

> *"Se acaba de crear una cuenta nueva de AWS. ¿Qué debe hacerse PRIMERO para asegurarla?"* → **Habilitar MFA en el usuario root, eliminar/evitar claves de acceso de root y crear un usuario administrador para el trabajo diario.**

## Tarjeta de bolsillo

| Palabra clave en la pregunta | Respuesta |
|---|---|
| EC2/app necesita acceso a AWS, "más seguro" | Instance role (instance profile), nunca claves |
| Lambda necesita permisos | Execution role |
| Claves de acceso hardcoded / almacenadas | Incorrecto — reemplazar por un IAM Role |
| Credenciales temporales / de corta duración | STS AssumeRole |
| Acceso entre cuentas de AWS | Rol en cuenta destino + trust policy |
| Tercero asume tu rol de forma segura | ExternalId en la trust policy |
| El rol existe pero "no se puede asumir" | Corregir la trust policy |
| Existe Allow pero la acción es denegada | Explicit Deny / SCP / Permission Boundary |
| Restricción en toda la org, aplica incluso a root | SCP (AWS Organizations) |
| Limitar permisos máximos de UN usuario/rol | Permission Boundary |
| Política en el recurso, tiene un Principal | Política basada en recursos (p. ej., bucket policy) |
| Mecanismo heredado de permisos en S3, evitar | S3 ACL (≠ Network ACL) |
| SSO, un login → muchas cuentas de AWS | IAM Identity Center |
| Federar Okta / Azure AD / AD corporativo | IAM Identity Center + SAML 2.0 |
| Federar clientes de una app (login Google/Facebook) | Cognito |
| Exigir MFA para una acción | Condition: aws:MultiFactorAuthPresent |
| Cuenta root | MFA activado, sin claves de acceso, no usar a diario |
| ¿Con quién se comparte externamente mi recurso? | IAM Access Analyzer |
| Encontrar usuarios sin uso / permisos obsoletos | Credentials report / access advisor |

IAM es la capa de "quién puede actuar" debajo de todo lo demás — a continuación viene Amazon S3, donde verás estas mismas políticas aparecer del lado del recurso como bucket policies.
