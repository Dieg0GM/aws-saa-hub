# Sección 30: Service Catalog y Trusted Advisor

## La idea

Dos servicios pequeños, un mismo objetivo: mantener a las personas fuera de problemas.

**AWS Service Catalog** es una **máquina expendedora de infraestructura preaprobada**. El equipo de nube abastece la máquina; todos los demás solo presionan un botón y obtienen un stack conforme y funcional — sin necesidad de tener las llaves de la cocina. En concreto: los administradores definen **products** (que en realidad son **plantillas de CloudFormation**) y los agrupan en **portfolios**, luego otorgan acceso a los usuarios finales para lanzarlos. El truco clave: los usuarios pueden lanzar estos stacks **sin tener permisos amplios de IAM por sí mismos** — Service Catalog los lanza en su nombre usando su propio rol restringido. Así, un científico de datos puede desplegar "el clúster de EMR aprobado" sin tener nunca permiso para crear clústeres de EMR directamente.

Frase señal: "permitir que los equipos desplieguen **solo configuraciones aprobadas, estandarizadas y conformes** mediante autoservicio" → **Service Catalog**.

**Trusted Advisor** es tu **consultor automatizado de AWS** — un auditor robot que analiza continuamente tu cuenta y te señala exactamente las mismas cosas por las que te cobraría un consultor humano.

## Los cinco pilares de Trusted Advisor

| Pilar | Ejemplos de verificaciones |
|---|---|
| **Cost Optimization** | Instancias EC2 inactivas, Elastic IPs sin asociar, RDS subutilizadas |
| **Performance** | Instancias sobreutilizadas, configuraciones de alta latencia |
| **Security** | Security Groups abiertos a 0.0.0.0/0, **falta de MFA en la cuenta root**, buckets de S3 públicos |
| **Fault Tolerance** | Falta de Multi-AZ, snapshots no tomados, exposición a una sola AZ |
| **Service Limits** | Te acercas a una **cuota de servicio** (por ejemplo, cerca del límite de VPC o EC2) |

**LA trampa:** (matiz evaluado en el examen): **el nivel gratuito de Trusted Advisor solo ofrece un puñado de verificaciones básicas** (seguridad básica + límites de servicio). Para desbloquear el **conjunto completo de verificaciones — incluidas todas las de Cost Optimization — necesitas un plan de soporte Business o Enterprise.** Si una pregunta dice "¿por qué el equipo no puede ver las verificaciones de optimización de costos?", la respuesta es su plan de soporte, no un problema de permisos.

También vale la pena recordar estos dos puntos:
- Trusted Advisor **recomienda**; no corrige. Combínalo con EventBridge/CloudWatch para generar alertas ante cambios en el estado de las verificaciones.
- Distínguelo de sus vecinos: **AWS Config** = "¿cumple este recurso *con mis reglas*?"; **Inspector** = vulnerabilidades de software en cargas de trabajo; **Trusted Advisor** = verificaciones amplias de buenas prácticas en los cinco pilares, incluidos costos y límites.

## Patrones de preguntas

> *"Equipos no técnicos deben desplegar infraestructura, pero solo configuraciones preaprobadas, sin otorgarles permisos amplios de IAM"* → **Service Catalog** (máquina expendedora: products en portfolios, lanzamiento en nombre del usuario)

> *"Identificar instancias inactivas y Elastic IPs sin asociar para reducir la factura"* → **Trusted Advisor** (pilar Cost Optimization)

> *"El equipo solo puede ver unas pocas verificaciones de Trusted Advisor — ¿por qué?"* → **Plan de soporte** (las verificaciones completas requieren Business/Enterprise)

> *"Recibir advertencias antes de alcanzar una cuota de servicio de AWS"* → **Verificación Service Limits de Trusted Advisor** (los límites tienen su propio pilar)

> *"Marcar Security Groups que permiten acceso sin restricciones y ausencia de MFA en root"* → **Trusted Advisor** (pilar Security)

> *"TI central administra productos estándar basados en CloudFormation para las unidades de negocio"* → **Portfolios de Service Catalog** (los products viven en portfolios, compartidos con usuarios/cuentas)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Stacks aprobados por autoservicio, IAM mínimo | Service Catalog |
| Product / portfolio | Términos de Service Catalog (plantilla CFN / grupo de products) |
| Recursos inactivos / sin usar / sin asociar | Trusted Advisor (Cost) |
| Advertencia de cercanía a cuota | Trusted Advisor (Service Limits) |
| Security Groups abiertos, verificación MFA en root | Trusted Advisor (Security) |
| Verificaciones completas bloqueadas | Plan de soporte Business/Enterprise |
| Cinco pilares | Cost, Performance, Security, Fault Tolerance, Service Limits |

Trusted Advisor te dice que la factura *podría* ser menor — el zoológico de herramientas de gestión de costos de la siguiente sección es cómo realmente la visualizas, configuras alertas sobre ella y la reduces.
