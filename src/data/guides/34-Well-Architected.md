# Sección 34: Well-Architected Framework

## La idea

El Well-Architected Framework es la respuesta de AWS a la pregunta: "¿cómo se ve lo *bien hecho* en la nube?". Piénsalo como la **lista de verificación de un inspector de edificios**: una casa puede mantenerse en pie y aun así reprobar la inspección — cableado defectuoso, sin salidas de emergencia, una factura de calefacción que te devora vivo. Los **seis pilares** del framework son las seis cosas que revisa el inspector, y en el examen no aparecen tanto como preguntas aisladas sino como el *lente* a través del cual la pregunta te obliga a mirar.

## Los seis pilares

| Pilar | Esencia en una línea | Servicios insignia |
|---|---|---|
| **Operational Excellence** | Operar y mejorar: todo como código, cambios pequeños y reversibles | CloudFormation, CloudWatch |
| **Security** | Mínimo privilegio, defensa en profundidad, cifrar en todas partes | IAM, KMS, GuardDuty |
| **Reliability** | Sobrevivir a fallos, recuperarse automáticamente, dejar de adivinar capacidad | Multi-AZ, Auto Scaling Groups, Route 53 |
| **Performance Efficiency** | Herramienta adecuada para cada trabajo, serverless primero, alcance global | Lambda, CloudFront, ElastiCache |
| **Cost Optimization** | Pagar solo por lo que usas y medirlo | Cost Explorer, Savings Plans, Spot |
| **Sustainability** | Maximizar la utilización, minimizar el cómputo desperdiciado | Graviton, serverless |

Un gancho de memoria: **"SO CRPS"** no suena muy musical, así que prueba esto — **"Operations Secure Reliable Performance Costs Sustainably"** (en inglés, siguiendo los nombres oficiales de los pilares), o simplemente imagina el recorrido del inspector: *cómo lo operas, cómo lo proteges, cómo sobrevive, qué tan rápido va, cuánto cuesta y cuánto consume.*

Un vistazo rápido a cada uno:

- **Operational Excellence** — infraestructura como código (CloudFormation), despliegues pequeños y frecuentes que puedas revertir, aprender de cada fallo.
- **Security** — aplicar mínimo privilegio (otorgar solo lo necesario), defender en capas (AWS WAF + Security Groups + NACLs), cifrar en reposo y en tránsito.
- **Reliability** — asumir que todo falla; diseñar para que nadie lo note. Multi-AZ, health checks, recuperación automática.
- **Performance Efficiency** — no ejecutes una base de datos en EC2 cuando existe RDS; usa caché con CloudFront/ElastiCache; experimenta con frecuencia.
- **Cost Optimization** — ajusta tamaños (right-size), usa Spot Instances para trabajo interrumpible, Savings Plans para cargas constantes, y *revisa la factura* (Cost Explorer).
- **Sustainability** — el pilar más reciente: menos servidores inactivos, hardware eficiente (Graviton), serverless siempre que sea posible.

**AWS Well-Architected Tool** es un **cuestionario gratuito en la consola**: respondes preguntas sobre una carga de trabajo, pilar por pilar, y genera un **plan de mejora**. "Revisar nuestra arquitectura contra buenas prácticas sin costo" → Well-Architected Tool.

## El ángulo del examen (aquí está el verdadero valor)

Los pilares casi nunca aparecen como "¿qué pilar es este?". En cambio, se esconden en el **calificador** de la pregunta: "la solución **MÁS rentable (MOST cost-effective)**", "mejorar la **confiabilidad (reliability)**", "con la **MENOR carga operativa (LEAST operational overhead)**". Ese calificador es el desempate — normalmente **dos respuestas funcionarían técnicamente**, y la palabra clave del pilar te indica cuál quiere AWS.

**LA trampa:** **elegir la solución que *funciona* en lugar de la solución que cumple el *calificador*.** Si dos opciones resuelven el problema, el adjetivo en mayúsculas define al ganador. Léelo primero, no al final.

## Patrones de preguntas

> *"Dos soluciones cumplen los requisitos; la pregunta pide la MÁS rentable (MOST cost-effective)"* → **la más económica que igualmente funciona** (Cost Optimization dirige la decisión — por ejemplo, Spot sobre On-Demand para procesamiento por lotes tolerante a fallos)

> *"Mejorar la confiabilidad (reliability) de una base de datos en una sola AZ"* → **Habilitar Multi-AZ** (pilar Reliability: sobrevivir a la caída de una AZ con failover automático)

> *"MENOR carga operativa (LEAST operational overhead) para ejecutar contenedores"* → **Fargate sobre el tipo de lanzamiento EC2** (Operational Excellence / servicios gestionados primero: sin servidores que parchear)

> *"Mejorar el rendimiento para usuarios globales"* → **CloudFront** (Performance Efficiency: ir a escala global, cachear en el borde)

> *"Asegurar que la arquitectura siga las buenas prácticas de AWS sin costo adicional"* → **AWS Well-Architected Tool** (cuestionario gratuito en la consola → plan de mejora)

> *"Reducir el impacto ambiental de la carga de trabajo"* → **Instancias Graviton / serverless** (Sustainability: maximizar la utilización)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| IaC, cambios pequeños y reversibles | Operational Excellence (CloudFormation) |
| Mínimo privilegio, cifrar en todas partes | Security (IAM, KMS, GuardDuty) |
| Sobrevivir a fallos, dejar de adivinar capacidad | Reliability (Multi-AZ, ASG, Route 53) |
| Herramienta adecuada, serverless primero, borde | Performance Efficiency (Lambda, CloudFront) |
| Pagar por lo que usas, medir el gasto | Cost Optimization (Cost Explorer, Savings Plans, Spot) |
| Maximizar utilización, Graviton | Sustainability |
| Revisión gratuita de buenas prácticas | Well-Architected Tool |
| "MÁS rentable / MENOR carga operativa" | El calificador decide entre dos respuestas válidas |

Mantén esos calificadores en tu visión periférica — donde más importan es en el territorio de la siguiente sección: Disaster Recovery, donde costo frente a velocidad de recuperación *es* toda la pregunta.
