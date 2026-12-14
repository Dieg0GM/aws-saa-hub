# Sección 22: AWS WAF, AWS Shield y el zoológico de servicios de seguridad

## La idea

Imagina tu aplicación como un club nocturno. El tráfico llega a raudales desde internet: la mayor parte es legítimo, pero algunos intentan colar inyección SQL por la puerta principal y otros son una turba de 10 millones de bots tratando de derribar la entrada. AWS te ofrece un **equipo de seguridad en capas**: un guardia inteligente en la puerta que revisa cada identificación (AWS WAF), policía antidisturbios que controla a las multitudes (AWS Shield), un jefe de seguridad que se asegura de que *todos* los clubes de tu cadena sigan la misma política de acceso (Firewall Manager) y toda una oficina de detectives vigilando las cámaras en busca de comportamientos sospechosos (GuardDuty, Macie, Inspector y compañía).

Al examen le encanta esta sección porque es sobre todo un **juego de emparejamiento**: lee el escenario y nombra al miembro correcto del equipo. Vamos a conocerlos.

### AWS WAF — el guardia de Capa 7

**AWS WAF** (Web Application Firewall) opera en **Capa 7** — la capa de aplicación —, lo que significa que realmente *lee las solicitudes HTTP*: URLs, encabezados, cadenas de consulta (query strings) y cuerpo del mensaje. Aclaración de jerga: «Capa 7» es la capa superior del modelo de red OSI, donde vive HTTP; las Capas 3/4 corresponden a paquetes IP crudos y conexiones TCP.

Como AWS WAF lee HTTP, puede atrapar cosas que un firewall de paquetes jamás detectaría:

| Tipo de regla | Qué detecta |
|---|---|
| **Reglas de SQL injection** | `' OR 1=1 --` oculto en un campo de formulario |
| **Reglas de XSS** | Cross-Site Scripting — etiquetas `<script>` maliciosas en la entrada |
| **Rate-based rules** | Demasiadas solicitudes **por IP** en 5 minutos → bloquea esa IP |
| **Geo-match** | Bloquear o permitir por país |
| **IP sets** | Listas explícitas de direcciones IP permitidas o denegadas |
| **Managed rule groups** | Paquetes de reglas preconstruidas de AWS/proveedores (por ej., conjunto básico **OWASP Top 10**) |

**Oro para el examen:** *«limitar la tasa de solicitudes por IP»* → **rate-based rule de AWS WAF**. Siempre.

Y una función excelente para pruebas: **Count mode** — la regla *cuenta* las coincidencias en lugar de bloquear, permitiéndote probar reglas con tráfico de producción sin afectar a usuarios reales. «Evaluar una regla nueva sin impactar a los usuarios» → Count mode.

**¿Dónde se puede adjuntar AWS WAF?** Solo en **puntos de entrada de Capa 7**:

```
        WAF can attach to:                WAF CANNOT attach to:
  ┌──────────────────────────┐         ┌─────────────────────┐
  │  CloudFront              │         │  NLB  (Layer 4!)     │
  │  ALB                     │         │  EC2 directly        │
  │  API Gateway             │         │  Route 53            │
  │  AppSync                 │         └─────────────────────┘
  │  Cognito User Pools      │
  └──────────────────────────┘
```

**LA trampa:** *«adjuntar AWS WAF a un Network Load Balancer»* → **imposible**. El NLB es Capa 4 (TCP) — nunca analiza HTTP, así que un firewall de Capa 7 no tiene nada que leer. AWS WAF necesita un frente de Capa 7: **CloudFront, ALB, API Gateway, AppSync o Cognito**.

### AWS Shield — la policía antidisturbios (DDoS)

**DDoS** = Distributed Denial of Service — miles de máquinas inundándote con tráfico para sacarte de línea.

- **AWS Shield Standard**: **gratuito, automático y para todos**. Protege contra ataques comunes de **Capa 3/4** (SYN floods, reflexión UDP). Ya lo tienes activo — no hay que habilitar nada.
- **AWS Shield Advanced**: **~$3,000/mes** (compromiso de 1 año). Añade **protección DDoS de Capa 7**, acceso 24/7 al **DDoS Response Team (DRT)** de expertos humanos a los que puedes llamar en medio de un ataque, y **protección de costos (cost protection)** — AWS reembolsa los cargos por escalado provocados por el ataque.

**Regla nemotécnica:** cualquier pregunta que mencione **DDoS de Capa 7, ayuda de expertos o reembolsos por escalado causado por un ataque** → **AWS Shield Advanced**. Un simple «proteger contra ataques DDoS comunes sin costo adicional» → **AWS Shield Standard** (ya está activado).

### Firewall Manager — el jefe de seguridad para toda la cadena

Tienes 50 cuentas de AWS en **AWS Organizations**. Quieres que cada ALB en cada cuenta — incluidas las cuentas que se creen *el mes próximo* — reciba automáticamente tus reglas de AWS WAF. ¿Hacerlo a mano? Una pesadilla. **AWS Firewall Manager** es el **administrador central de políticas**: defines políticas de seguridad una sola vez (reglas de AWS WAF, AWS Shield Advanced, reglas de Security Groups, reglas de Network Firewall) y las **aplica automáticamente en toda la organización**, incluidas las **cuentas nuevas y recursos nuevos a medida que aparecen**.

**Prerrequisitos (evaluados en el examen):** requiere **AWS Organizations** + **AWS Config** habilitados.

**LA trampa:** *«cada nueva cuenta recibe automáticamente las políticas de seguridad»* → esa idea de **automáticamente en todas las cuentas** significa **Firewall Manager**, no AWS WAF por sí solo. AWS WAF es la regla; Firewall Manager es la máquina de despliegue.

### Network Firewall — el inspector de toda la VPC

**AWS Network Firewall** es un **firewall administrado para toda tu VPC**, que inspecciona tráfico en las **Capas 3 a 7** — piensa en prevención de intrusiones, filtrado de dominios y reglas con estado (stateful) para *todo* el tráfico que entra y sale de la VPC, no solo HTTP hacia un ALB. Si el escenario dice *«inspeccionar todo el tráfico en la VPC»* o *«filtrar tráfico saliente hacia dominios específicos para toda la VPC»* → **Network Firewall**.

### El zoológico de detección — definiciones en una línea que debes dominar al instante

Estas son preguntas puras de emparejamiento. Grábate estas definiciones:

| Servicio | Definición en una línea |
|---|---|
| **GuardDuty** | **Detección de amenazas con ML** sobre **CloudTrail, VPC Flow Logs y logs de DNS** — sin agentes. Detecta **criptominería, llamadas a API inusuales y credenciales comprometidas** |
| **Macie** | **Descubrimiento de PII / datos sensibles en S3** (ML encuentra tarjetas de crédito, números de seguro social) |
| **Inspector** | **Escáner de vulnerabilidades** — **CVEs** en **EC2 (mediante SSM agent), imágenes de contenedores en ECR y Lambda** |
| **Security Hub** | **Panel de agregación** — recopila hallazgos de todos los anteriores + ejecuta estándares de cumplimiento (CIS, PCI) |
| **Detective** | **Investigar DESPUÉS de un hallazgo** — construye un grafo de relaciones para encontrar la **causa raíz** |
| **Artifact** | **Descargar informes de cumplimiento de AWS** (SOC, PCI, ISO) para entregarlos a auditores |

Modelo mental del flujo:

```
GuardDuty/Macie/Inspector ──findings──▶ Security Hub (one dashboard)
                                              │
                              "wait, WHY did this happen?"
                                              ▼
                                          Detective (root cause)
```

**LA trampa:** *«GuardDuty vs Inspector»* — GuardDuty observa **comportamiento en logs** (amenazas que están ocurriendo ahora); Inspector escanea **software en busca de vulnerabilidades** (brechas que *podrían* explotarse). Amenaza = GuardDuty; CVE = Inspector.

**LA trampa:** *«Macie para EC2 o RDS»* → no. **Macie es exclusivo de S3.**

## Patrones de preguntas

> *"Bloquear ataques de SQL injection contra una aplicación detrás de un ALB"* → **AWS WAF en el ALB** (las reglas de Capa 7 leen HTTP).

> *"Limitar cada IP cliente a 2,000 solicitudes cada 5 minutos"* → **Rate-based rule de AWS WAF** («límite de tasa por IP» es la jugada insignia de AWS WAF).

> *"Protección contra ataques DDoS comunes sin costo adicional"* → **AWS Shield Standard** (gratuito, automático, Capa 3/4).

> *"Una empresa sufrió un gran ataque DDoS y quiere soporte experto durante ataques y reembolsos por costos de escalado provocados por el ataque"* → **AWS Shield Advanced** (DRT + cost protection = el nivel de $3k).

> *"Asegurar que las reglas de AWS WAF se apliquen a todos los ALBs en 50 cuentas, incluidas cuentas futuras"* → **Firewall Manager** (aplicación automática a nivel de organización; requiere AWS Organizations + AWS Config).

> *"Identificar buckets de S3 que contienen información de identificación personal (PII)"* → **Macie** (PII en S3, punto).

> *"Alertar cuando instancias EC2 se usan para minería de criptomonedas o se ven comprometidas credenciales"* → **GuardDuty** (ML sobre logs de CloudTrail/Flow/DNS, sin agentes).

> *"Escanear continuamente instancias EC2 e imágenes de contenedores en busca de vulnerabilidades de software (CVEs)"* → **Inspector** (agente SSM en EC2, ECR y Lambda).

> *"Un único panel centralizado para hallazgos de seguridad en todas las cuentas y servicios"* → **Security Hub** (el panel de agregación).

> *"Después de un hallazgo de GuardDuty, analizar e identificar la causa raíz del incidente"* → **Detective** (grafo de investigación posterior al hallazgo).

> *"Un auditor solicita los informes de cumplimiento SOC 2 / PCI de AWS"* → **Artifact** (descarga autoservicio de informes).

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| SQLi / XSS / filtrado HTTP | AWS WAF |
| Límite de tasa por IP | Rate-based rule de AWS WAF |
| Probar regla sin bloquear | Count mode de AWS WAF |
| Puntos de adjunción de AWS WAF | CloudFront, ALB, API Gateway, AppSync, Cognito (nunca NLB/EC2) |
| DDoS gratuito y automático (Capa 3/4) | AWS Shield Standard |
| DDoS Capa 7 / DRT / cost protection | AWS Shield Advanced ($3k/mes) |
| Políticas de seguridad en toda la org, automático en cuentas nuevas | Firewall Manager (requiere AWS Organizations + AWS Config) |
| Inspeccionar TODO el tráfico de la VPC (Capas 3–7) | Network Firewall |
| Criptominería / llamadas API anómalas / sin agentes | GuardDuty |
| PII en S3 | Macie |
| CVEs en EC2/ECR/Lambda | Inspector |
| Un panel de hallazgos + verificaciones de cumplimiento | Security Hub |
| Causa raíz después de un hallazgo | Detective |
| Informes SOC/PCI/ISO para auditores | Artifact |

Ya tienes dominado al equipo de seguridad — a continuación, el servicio que decide siquiera quiénes son los *usuarios* de tu aplicación: Cognito.
