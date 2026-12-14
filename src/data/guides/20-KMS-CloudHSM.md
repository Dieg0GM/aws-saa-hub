# Sección 20: KMS y CloudHSM

## La idea

Hablar de cifrado es fácil, pero hacerlo bien es difícil: lo complicado nunca son las matemáticas, sino la **gestión de claves**: dónde viven las claves, quién puede usarlas, cómo rotarlas y cómo demostrar quién las tocó.

Imagina una **bóveda bancaria con un libro de registro de firmas**. **KMS** (**Key Management Service**) es la bóveda compartida del banco: tus claves viven en cajas de seguridad, el personal del banco (AWS) opera la bóveda, casi todos los servicios de AWS saben cómo acercarse a ella y **cada vez que se usa una clave, queda anotado en el registro** — ese registro es **CloudTrail**, y esa pista de auditoría es el **superpoder de KMS**. **CloudHSM** es distinto: es alquilar una **sala de bóveda privada completa** — hardware dedicado, tus reglas, y ni siquiera el personal del banco **puede ver el interior**.

Aclaremos la jerga: **KMS** almacena y administra **claves de cifrado** de forma centralizada; se integra básicamente con todos los servicios de AWS (S3, EBS, RDS, variables de entorno de Lambda...). **HSM** = **Hardware Security Module**, un dispositivo físico resistente a manipulaciones que realiza operaciones criptográficas.

## Tipos de claves de KMS

| Tipo | Costo | Rotación | Control |
|---|---|---|---|
| **AWS-managed** (`aws/s3`, etc.) | gratuita | automática | ninguno — AWS la administra |
| **Customer-managed key (CMK)** | **$1/mes** | **auto-rotación opcional (anual)** | total: tu key policy, deshabilitar/eliminar |
| **AWS-owned** | invisible | — | ninguno; compartida entre cuentas, nunca la ves |

Si necesitas control — tu propia key policy, concesiones entre cuentas (cross-account grants), rotación que puedas demostrar en una auditoría → **customer-managed key**.

**Key policies + IAM: AMBAS deben permitirlo.** El acceso para usar una clave = la **key policy** dice que sí **y** la **IAM policy** del invocador dice que sí. Un usuario con `kms:*` en IAM igual recibirá denegación si la key policy no se lo permite.

## Cifrado de sobre (envelope encryption) — la regla de ≤4KB

**KMS solo cifra directamente datos de hasta 4KB.** Para cualquier tamaño mayor, usa el patrón **GenerateDataKey** (**envelope encryption**):

```
 You: "GenerateDataKey" ──▶ KMS
 KMS returns: ┌─ plaintext data key  (use it to encrypt your 100MB locally, then discard)
              └─ encrypted data key  (store it next to the ciphertext)
 Decrypt later: send encrypted data key ─▶ KMS unwraps it ─▶ decrypt locally
```

Los datos grandes nunca viajan a KMS; KMS solo envuelve/desenvuelve la pequeña **data key**. «Cifrar un archivo grande con KMS» → **envelope encryption / GenerateDataKey**, nunca «KMS lo cifra directamente».

## Eliminación, Multi-Region y S3 Bucket Keys

**LA trampa:** **NO existe eliminación inmediata de claves.** Programar la eliminación impone un **período de espera obligatorio de 7–30 días** (por defecto 30). Cualquier respuesta que «elimine la clave de KMS inmediatamente» es incorrecta: eliminar una clave vuelve irrecuperable todo lo que cifró, por lo que AWS te obliga a esperar. ¿Necesitas detener su uso *ahora mismo*? **Deshabilita** la clave (instantáneo y reversible).

**Multi-Region keys**: el **mismo material de clave** replicado en otras Regions con IDs de clave coincidentes — **cifra en una Region, descifra en otra**. Los casos de uso: **DynamoDB Global Tables, recuperación ante desastres cross-Region**, cifrado del lado del cliente para datos que se mueven globalmente.

**Resumen de S3 Bucket Key**: en lugar de una llamada a KMS por cada objeto, S3 usa una clave de corta duración a nivel de bucket → **muchas menos llamadas a la API de KMS → más económico** (los costos de solicitudes a KMS caen ~99%), a cambio de una **granularidad de auditoría más gruesa en CloudTrail** (ves eventos de la clave del bucket, no un evento por objeto).

## CloudHSM — cuando la bóveda compartida no alcanza

**CloudHSM** = módulos de seguridad de hardware **dedicados y de un solo inquilino (single-tenant)** en tu VPC.

- Validado bajo **FIPS 140-2 NIVEL 3** — **KMS es Nivel 2**. En cuanto una pregunta diga «Level 3» (Nivel 3), la respuesta es CloudHSM. (FIPS 140-2 es el estándar de seguridad para módulos criptográficos del gobierno de EE. UU.; el Nivel 3 añade requisitos de resistencia física a manipulaciones).
- **TÚ administras las claves; AWS no tiene acceso a ellas** — AWS solo administra el hardware.
- Casos de uso: mandatos estrictos de **regulación/cumplimiento**, custodia total de claves estilo **BYOK**, **descarga de SSL/TLS (SSL/TLS offload)**, ejecutar tu propia autoridad certificadora (CA).

**Regla de decisión:** «AWS no debe poder acceder a las claves» / «FIPS 140-2 Level 3» / «hardware dedicado» → **CloudHSM**. Todo lo demás — integración, auditoría, bajo costo, simplicidad → **KMS**.

## Patrones de preguntas

> *"El equipo de seguridad debe auditar cada uso de una clave de cifrado."* → **KMS + CloudTrail** (cada uso de clave se registra — el superpoder de KMS).

> *"Cifrar un archivo de 100MB usando KMS."* → **Envelope encryption mediante GenerateDataKey** (KMS solo cifra directamente ≤4KB).

> *"Una clave comprometida debe eliminarse de inmediato."* → **Imposible — período de espera obligatorio de 7–30 días; deshabilítala ahora en su lugar**.

> *"El cumplimiento requiere módulos validados bajo FIPS 140-2 Level 3."* → **CloudHSM** (KMS es Level 2).

> *"Las claves deben ser inaccesibles incluso para AWS."* → **CloudHSM** (single-tenant, controlado por el cliente).

> *"Cifrar datos en us-east-1 y descifrar el mismo texto cifrado en eu-west-1 (DR/global tables)."* → **KMS multi-Region keys**.

> *"Las claves deben rotarse automáticamente cada año bajo control de la empresa."* → **Customer-managed key con auto-rotación habilitada**.

> *"Los costos de solicitudes de KMS se dispararon por millones de objetos en S3 con SSE-KMS."* → **Habilitar S3 Bucket Key** (menos llamadas a KMS; aceptar auditoría menos granular).

> *"Un usuario tiene permisos completos de KMS en IAM pero sigue recibiendo AccessDenied en una clave."* → **La key policy no lo permite — TANTO la key policy como IAM deben dar permiso**.

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Auditar cada uso de clave | KMS + CloudTrail |
| Clave gratuita rotada por AWS | AWS-managed key |
| Tus políticas, $1/mes, rotación anual | Customer-managed key |
| Cifrar > 4KB | Envelope encryption / GenerateDataKey |
| Eliminar clave ahora | Imposible — espera de 7–30 días (deshabilitar en su lugar) |
| Cifrar/descifrar entre Regions | Multi-Region keys |
| Reducir costos de KMS en S3 | S3 Bucket Key |
| FIPS 140-2 Level 3 | CloudHSM |
| «AWS no puede ver las claves» / hardware dedicado | CloudHSM |
| SSL offload / propia CA | CloudHSM |
| El acceso requiere key policy Y IAM | Ambas deben permitirlo |

Ya tienes las claves en tus manos — a continuación, las cajas fuertes donde las aplicaciones guardan sus contraseñas: Secrets Manager y Parameter Store.
