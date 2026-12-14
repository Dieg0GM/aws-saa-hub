# Sección 29: AWS Organizations y Control Tower

## La idea

Las empresas reales no operan con una sola cuenta de AWS — operan con docenas: una por equipo, por entorno, por proyecto, porque las cuentas son el límite de aislamiento más sólido que ofrece AWS. **AWS Organizations** es la forma de administrarlas en conjunto: una **management account** en la cima, y todas las demás cuentas (cada una llamada **member account**) cuelgan de un árbol: **Root → OUs (Organizational Units) → cuentas**.

Piénsalo como un edificio de oficinas. La management account es el propietario del edificio. Cada OU es un piso (piso de Producción, piso de Sandbox) y cada cuenta es una oficina en ese piso. El propietario puede fijar reglas en cualquier piso — "prohibido encender fuego en el piso 3" — y todas las oficinas de ese piso deben obedecer, *sin importar lo que diga la política interna de su propia oficina*. Esas reglas del edificio son las **SCPs**.

## Conceptos clave

**Consolidated billing** — toda la organización recibe **una sola factura**, pagada por la management account. Mejor aún, el uso se **agrupa para descuentos por volumen**, y las **Reserved Instances y Savings Plans se comparten entre cuentas** de forma predeterminada: si la cuenta A compró una RI que no está usando, la instancia equivalente en la cuenta B recibe el descuento. "Múltiples cuentas, se desea una sola factura y descuentos compartidos" → Organizations consolidated billing.

**SCPs (Service Control Policies)** — el tema favorito del examen. Tres hechos que debes grabar a fuego:

- Las SCPs son **TECHOS de permisos**, no concesiones. Definen el *máximo* de lo que las identidades en una cuenta **pueden llegar a hacer** — **nunca otorgan permisos a nadie**. Un usuario aún necesita una IAM Policy que permita la acción.
- **Permiso efectivo = la SCP lo permite Y la IAM Policy lo permite.** Si cualquiera de las dos deniega = denegado.
- Se adjuntan al **Root, OUs o cuentas individuales** y se propagan en cascada hacia abajo en el árbol. Uso clásico: guardrails con denegación explícita — "impedir que cualquier cuenta use Regions fuera de eu-west-1", "impedir que alguien deshabilite CloudTrail".

**LA trampa:** **las SCPs NO se aplican a la management account.** El propietario del edificio está exento de las reglas del edificio. Si una pregunta dice "la restricción también debe aplicarse a la management account", una SCP por sí sola no puede hacerlo — y ese es precisamente el punto que se está evaluando. (Corolario de buena práctica: mantener las cargas de trabajo fuera de la management account).

Un segundo patrón engañoso: *"Un usuario tiene AdministratorAccess en una member account pero recibe Access Denied."* Nada está roto — **revisa la SCP** en su cuenta u OU.

**Control Tower** — Organizations te entrega el árbol base; **Control Tower es la configuración automatizada y prescriptiva construida sobre él**. Crea una **landing zone** (un entorno multicuenta prearquitecturado con registro centralizado, cuentas de auditoría y SSO), y proporciona:

| Componente | Qué hace |
|---|---|
| **Account Factory** | Creación autoservicio de **cuentas nuevas, estandarizadas y preconfiguradas** |
| **Preventive guardrails** | Implementados como **SCPs** — *bloquean* acciones no permitidas |
| **Detective guardrails** | Implementados como **reglas de AWS Config** — *detectan y marcan* infracciones a posteriori |

Frase señal: "configurar / automatizar un **entorno multicuenta gobernado y seguro** con buenas prácticas" → **Control Tower**. Si la pregunta trata solo de agrupar cuentas o facturación, Organizations por sí solo basta.

**RAM (Resource Access Manager)** — comparte **recursos reales** entre cuentas sin duplicarlos: **Subnets de VPC** (múltiples cuentas lanzando recursos en una sola VPC compartida), **Transit Gateways**, **reglas de Route 53 Resolver**, configuraciones de License Manager. "Evitar construir la misma red en cada cuenta" → RAM.

## Patrones de preguntas

> *"Impedir que todas las cuentas de la organización lancen recursos fuera de las Regions aprobadas"* → **SCP en el Root/OU** (techo a nivel de organización = SCP)

> *"Una SCP deniega una acción, pero la management account aún puede realizarla — ¿por qué?"* → **Las SCPs no se aplican a la management account** (la trampa de la exención)

> *"Nuevos equipos necesitan cuentas de AWS preconfiguradas con líneas base de seguridad, mediante autoservicio"* → **Control Tower Account Factory** (provisión estandarizada de cuentas)

> *"La empresa quiere una sola factura y compartir descuentos de Reserved Instances entre cuentas"* → **Organizations consolidated billing** (uso agrupado, RI/SP compartidos)

> *"Múltiples cuentas deben usar las mismas Subnets de VPC / un Transit Gateway central"* → **AWS RAM** (compartir, no duplicar)

> *"Un IAM User tiene política de administrador completo en una member account pero se le deniega el acceso — ¿qué revisar?"* → **La SCP** (el techo prevalece sobre el permiso de IAM)

> *"Configurar automáticamente un entorno multicuenta siguiendo las buenas prácticas de AWS"* → **Control Tower** (landing zone + guardrails)

> *"Guardrail que marca recursos no conformes pero no bloquea su creación"* → **Detective guardrail** (regla de AWS Config; preventive = SCP = bloquear)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Bloquear acciones en toda la org / por OU | SCP |
| ¿La SCP otorga permisos? | Nunca — solo techo (también requiere permiso de IAM) |
| SCP frente a management account | No aplica — está exenta |
| Una factura, descuentos RI/SP compartidos | Consolidated billing |
| Configuración multicuenta gobernada y automatizada | Control Tower |
| Cuentas nuevas estandarizadas por autoservicio | Account Factory |
| Preventive guardrail | SCP (bloquea) |
| Detective guardrail | Regla de AWS Config (marca) |
| Compartir Subnets / TGW / reglas de Resolver | RAM |
| Administrador denegado en member account | Revisar la SCP |

La gobernanza define qué cuentas pueden hacer qué — la siguiente capa hacia abajo es permitir que los equipos lancen de forma segura solo infraestructura preaprobada, que es el trabajo de Service Catalog.
