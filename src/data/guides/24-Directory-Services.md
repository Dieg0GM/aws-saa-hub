# Sección 24: Directory Service

## La idea

Primero, ¿qué *es* Active Directory? Si nunca trabajaste en un entorno Windows: **Active Directory (AD)** es el sistema on-premises de Microsoft que funciona como la **guía telefónica corporativa más el llavero maestro**. Almacena cada **usuario, equipo y grupo** de la empresa y, cuando Alice inicia sesión en su laptop, AD es quien verifica su contraseña y decide qué unidades compartidas e impresoras puede usar. Los usuarios inician sesión en un **dominio** (como `corp.example.com`), y casi todas las grandes empresas del mundo lo utilizan. Jerga relacionada: **LDAP** es el protocolo estándar para comunicarse con directorios como AD; **domain join** significa unir una máquina al dominio de AD para que obedezca sus reglas.

Ahora el problema en la nube: tu empresa migra cargas de trabajo a AWS, pero la guía telefónica sigue viviendo en la sala de servidores on-premises. Los servicios Windows en AWS — **FSx for Windows File Server, Amazon WorkSpaces (escritorios virtuales), RDS for SQL Server** — *necesitan* un directorio contra el cual autenticarse. AWS te da **tres opciones**, y el examen evalúa si sabes elegir la correcta a partir de un escenario.

La analogía: tu AD on-premises es la sala de archivos de la sede central.
- **AWS Managed Microsoft AD** = construir una **sala de archivos completa en una sucursal** en AWS y, opcionalmente, conectarla con la sede central mediante una ruta de mensajería de confianza.
- **AD Connector** = instalar solo una **línea telefónica**: cada consulta llama a la sede central; no se almacena nada en la sucursal.
- **Simple AD** = una **fotocopia económica** de una sala de archivos — sirve para cosas pequeñas, pero no es el producto real de Microsoft.

### Las tres opciones (la tabla que debes memorizar)

| | **AWS Managed Microsoft AD** | **AD Connector** | **Simple AD** |
|---|---|---|---|
| Qué es realmente | **Microsoft AD REAL** ejecutándose en AWS | Un **PROXY** — solo reenvía solicitudes de autenticación | Clon compatible con AD **basado en Samba** |
| ¿Usuarios almacenados en AWS? | Sí | **No — nada se almacena en AWS** | Sí |
| ¿Funciona con AD on-premises? | Sí — **relación de CONFIANZA (trust)** (two-way trust; usa usuarios de **ambos** lados) | Sí — *solo* redirige hacia on-premises | **SIN confianza (trust)** — solo independiente |
| Soporte de MFA | **Sí** | Sí (mediante RADIUS on-premises) | **Sin MFA** |
| Ideal para | **Funciones completas de AD en la nube**; domain join de EC2; integración con RDS/FSx; híbrido mediante trust | **«Mantener todas las identidades on-premises»**, permitiendo que servicios de AWS autentiquen contra ellas | **LDAP básico económico**, organizaciones pequeñas, **< 5,000 usuarios** |

Aclaración de jerga: una **relación de confianza (trust relationship)** significa que dos bosques de AD independientes acuerdan aceptar los inicios de sesión del otro — el AD en la nube confía en el AD on-premises y viceversa (**two-way trust**), de modo que los usuarios de *cualquiera* de los directorios pueden acceder a recursos en *ambos* lados, sin sincronizar contraseñas hacia la nube.

```
 Managed Microsoft AD          AD Connector              Simple AD
 ┌─────────────────┐         ┌──────────────┐         ┌──────────────┐
 │  Full AD in AWS │◀═trust═▶│  proxy only  │────────▶│ standalone   │
 │  (users stored) │  on-prem│ (no users in │  on-prem│ Samba clone  │
 │                 │    AD   │     AWS)     │    AD   │ no trust/MFA │
 └─────────────────┘         └──────────────┘         └──────────────┘
   full copy w/ trust        phone line to HQ           budget clone
```

### Cómo los distingue el examen

- **AWS Managed Microsoft AD** es la respuesta cuando el escenario necesita *la maquinaria real de AD en AWS*: **domain join de instancias EC2 Windows**, **MFA**, integración fluida con **RDS for SQL Server / FSx for Windows / WorkSpaces**, o una **relación de confianza (trust) con on-premises** para que ambos conjuntos de usuarios funcionen. Frase clave a detectar: *«funciones completas de AD en la nube»* o *«trust con on-premises»*.
- **AD Connector** es la respuesta cuando el cumplimiento o las políticas dictan que **las identidades nunca deben almacenarse en la nube**. Es un conducto, no un directorio: cada autenticación se redirige a los controladores de dominio on-premises. (Corolario: si cae el enlace VPN/Direct Connect hacia on-premises, la autenticación cae con él).
- **Simple AD** es la respuesta cuando aparecen las palabras **«menor costo»**, **«LDAP básico»**, **«organización pequeña»** — y *nada* en el escenario menciona trust, MFA ni integración on-premises.

**LA trampa:** *«conectar Simple AD a un AD on-premises mediante un trust»* → **no se puede**. Simple AD **no soporta trust ni MFA** — en cuanto aparezca cualquiera de esas dos palabras, Simple AD queda descartado.

**LA trampa:** *«AD Connector como directorio independiente»* → tampoco se puede. Una línea telefónica sin sede central al otro lado no conecta con nada — **AD Connector requiere un AD on-premises existente**.

### El patrón de emparejamiento habitual

Recuerda este trío, porque alimenta la mayoría de las preguntas de directorios: **FSx for Windows File Server, Amazon WorkSpaces y RDS for SQL Server (Windows Authentication) requieren un directorio.** La pregunta rara vez es «¿necesito un directorio?», sino *cuál* de las tres opciones encaja con las restricciones dadas. FSx + «usar nuestras identidades on-premises existentes» → AWS Managed Microsoft AD con trust, o AD Connector. FSx + «necesita MFA y AD residente en la nube» → AWS Managed Microsoft AD.

**Regla nemotécnica:** **Managed AD = copia completa con trust; Connector = línea telefónica hacia on-premises; Simple = clon económico.**

## Patrones de preguntas

> *"Desplegar FSx for Windows File Server; los usuarios deben autenticarse con sus identidades de AD on-premises existentes"* → **AWS Managed Microsoft AD con trust, o AD Connector** (ambos permiten usar identidades on-premises; elige la que ofrezcan las opciones).

> *"La política de seguridad exige que ninguna identidad de usuario se almacene en la nube"* → **AD Connector** (solo proxy — toda la autenticación se redirige a on-premises, nada se guarda en AWS).

> *"Una empresa pequeña necesita un directorio básico compatible con LDAP y de bajo costo para una aplicación"* → **Simple AD** (Samba económico independiente, adecuado por debajo de ~5,000 usuarios).

> *"Instancias EC2 Windows deben unirse a un dominio y se requiere MFA"* → **AWS Managed Microsoft AD** (AD real: domain join + MFA; Simple AD no tiene MFA ni trust).

> *"Establecer una relación de confianza bidireccional (two-way trust) entre AWS y el dominio on-premises para que usuarios de ambos lados accedan a los recursos"* → **AWS Managed Microsoft AD** (la única opción que admite relaciones de confianza).

> *"RDS for SQL Server con Windows Authentication para usuarios corporativos"* → **AWS Managed Microsoft AD** (RDS se integra directamente con él; añade un trust para usuarios on-premises).

> *"Escritorios WorkSpaces autenticándose contra AD on-premises sin replicar el directorio"* → **AD Connector** (línea telefónica: la autenticación viaja de vuelta a on-premises).

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Funciones completas de AD en AWS | AWS Managed Microsoft AD |
| Relación de confianza (trust) con on-premises | AWS Managed Microsoft AD (two-way trust) |
| MFA + domain join | AWS Managed Microsoft AD |
| Sin identidades almacenadas en la nube | AD Connector |
| Proxy / redirigir autenticación a on-premises | AD Connector |
| Bajo costo, LDAP básico, organización pequeña | Simple AD |
| Sin trust, sin MFA | Límites de Simple AD |
| FSx for Windows / WorkSpaces / RDS SQL Server | Todos necesitan un directorio — elige entre los tres |
| Regla nemotécnica | Copia completa con trust / línea telefónica / clon económico |

Directory Service resuelve *quiénes* son los usuarios on-premises en la nube — a continuación resolvemos dónde viven sus *archivos*, con el equipo puente de almacenamiento híbrido: Storage Gateway, DataSync y Transfer Family.
