# Sección 5: Elastic Load Balancing & Auto Scaling

## La idea

Imagina un restaurante popular con una sola puerta principal y un anfitrión parado en ella. Los comensales no entran a deambular para elegir su propia mesa — se acercan al anfitrión, y el anfitrión los sienta en la mesa que esté libre. Si una mesa se rompe (pata floja, sopa derramada por todas partes), el anfitrión simplemente deja de sentar gente ahí hasta que la reparen. Los comensales nunca saben ni les importa qué mesa les tocó; solo conocen la única dirección del restaurante.

Ese anfitrión es un **balanceador de carga (load balancer)**. Tus servidores (instancias EC2) son las mesas. El balanceador de carga ofrece a los clientes **un único nombre DNS** (una sola puerta principal), **distribuye el tráfico entrante** entre muchos servidores y ejecuta constantemente **health checks** — pequeños avisos de "¿estás bien?" — para dejar de enviar tráfico a cualquier servidor que esté enfermo. Cuando el servidor se recupera, el tráfico vuelve a fluir hacia él.

Auto Scaling es el gerente del restaurante que observa qué tan lleno está y **agrega o quita mesas** para ajustarse a la demanda. Júntalos y obtienes la arquitectura clásica de AWS: un Elastic Load Balancer (ELB) al frente y un Auto Scaling Group (ASG) detrás, creciendo y encogiéndose con la carga y autorreparándose cuando las instancias mueren.

## Capas OSI en 60 segundos (necesitas esto para elegir el LB correcto)

Las redes se describen en "capas" — el modelo OSI — y el examen espera que conozcas las capas 3, 4 y 7. Piénsalo como el **correo postal**:

- **Capa 3 (Red / Network)** = la **dirección en el sobre**. Solo una dirección IP — ¿a qué edificio va esto?
- **Capa 4 (Transporte / Transport)** = la dirección del sobre **más el número de apartamento** — el **puerto** (como el puerto TCP 443 o el puerto UDP 3000). ¿Qué edificio Y qué puerta dentro de él?
- **Capa 7 (Aplicación / Application)** = el cartero **abre el sobre y lee la carta**. Ahora puedes ver detalles HTTP: la ruta URL (`/api/orders`), encabezados, cookies, nombres de host.

**La capa en la que trabaja un balanceador de carga = qué tan profundo mira dentro del tráfico = qué decisiones PUEDE tomar.** Un balanceador de capa 4 nunca abre el sobre, así que no puede enrutar según rutas URL — es ciego a ellas. Pero no abrir sobres lo hace *rápido*. Ese compromiso es toda la historia de ALB vs NLB.

## Los cuatro balanceadores de carga

| | Capa | Protocolos | Superpoder | Pista de examen |
|---|---|---|---|---|
| **ALB** (Application Load Balancer) | 7 | HTTP, HTTPS, gRPC | Enrutamiento inteligente por ruta/host/encabezado | "enrutar `/api` hacia...", microservicios, AWS WAF |
| **NLB** (Network Load Balancer) | 4 | TCP, UDP, TLS | Velocidad + **IP estática** | "millones de solicitudes", UDP, "incluir IPs en lista blanca (whitelist)" |
| **GLB** (Gateway Load Balancer) | 3 | Paquetes IP (GENEVE) | Envía el tráfico *a través de* flotas de dispositivos virtuales (appliances) | "firewall/IDS/IPS de terceros" |
| **CLB** (Classic Load Balancer) | 4/7 | Antiguo | Ninguno — **heredado (legacy)** | Si CLB aparece como opción de respuesta, es incorrecta |

### ALB — el anfitrión inteligente (Capa 7)

El ALB abre todos los sobres. Como lee HTTP, puede tomar decisiones de **enrutamiento basado en contenido**:

- **Enrutamiento por ruta (Path routing)**: `/api/*` → el Target Group de la API, `/images/*` → los servidores de imágenes
- **Enrutamiento por host (Host routing)**: `app.example.com` → un grupo, `admin.example.com` → otro
- **Enrutamiento por encabezado / cadena de consulta (Header / query-string routing)**: enrutar por un encabezado personalizado o `?version=beta`

Datos clave para fijar:

- Los destinos pueden ser **instancias EC2, IPs privadas, funciones de AWS Lambda o contenedores (ECS)** — agrupados en **Target Groups**.
- El ALB termina la conexión del cliente y abre una nueva hacia el destino, por lo que el destino ve la IP del ALB. La IP real del cliente se pasa en el encabezado **`X-Forwarded-For`**. *"La app necesita la IP del cliente detrás de un ALB"* → leer `X-Forwarded-For`.
- **AWS WAF se adjunta al ALB** (un firewall de aplicaciones web inspecciona HTTP — necesita Capa 7, por lo que no puede adjuntarse a un NLB).
- **Sticky sessions**: una cookie fija a un usuario al mismo destino — para aplicaciones heredadas que guardan el estado de sesión localmente. (Mejor diseño: externalizar la sesión a ElastiCache/DynamoDB, pero "sticky sessions" es la respuesta rápida.)
- **Mapeo dinámico de puertos (Dynamic port mapping)** con ECS: múltiples contenedores de la misma app en una instancia, cada uno en un puerto aleatorio — el ALB los rastrea y enruta hacia ellos. Así es como empaquetas contenedores con alta densidad.
- El ALB te da un **nombre DNS, no una IP estática**. **LA trampa:** *"los clientes deben poner en lista blanca una IP fija"* → el ALB **no puede** hacer esto → pon un **NLB** al frente o usa **Global Accelerator**.

### NLB — el anfitrión rápido y sin preguntas (Capa 4)

El NLB nunca abre sobres. Ve IP + puerto y reenvía, a una velocidad vertiginosa:

- Maneja **millones de solicitudes por segundo** con **latencia ultrabaja** — la respuesta a las palabras clave de "rendimiento extremo".
- Habla **cualquier TCP o UDP** — servidores de videojuegos, IoT, MQTT, protocolos binarios personalizados. ALB no puede manejar UDP; NLB sí.
- **Una IP estática por AZ**, y puedes asignar tus propias **Elastic IPs**. Esta es LA respuesta para listas blancas (whitelisting).
- **Preserva la IP de origen del cliente** por defecto — los destinos ven al cliente real, sin trucos de encabezados.
- **Requerido como frente de un endpoint service de AWS PrivateLink** — cuando expones tu app de forma privada a otras VPCs, un NLB (o un ALB detrás de un NLB) va al frente. (Más en la Sección 6.)

### GLB — el plomero de dispositivos de seguridad (Capa 3)

El Gateway Load Balancer tiene exactamente **un trabajo**: empujar transparentemente todo el tráfico **a través de una flota de appliances de seguridad de terceros** — sistemas de detección/prevención de intrusiones (IDS/IPS), firewalls de nueva generación, inspectores profundos de paquetes — antes de que llegue a tu app. Es un "bache en el cable" (bump in the wire): el tráfico entra por un lado, pasa por los appliances, sale por el otro, y nadie tiene que cambiar direcciones IP.

- Usa el **protocolo GENEVE en el puerto 6081** (un dato reconocible de examen).
- El mapeo de palabras clave es mecánico: *"inspeccionar el tráfico con appliances de seguridad de terceros / socios"* → **GLB**. Siempre.

### CLB — el anfitrión jubilado

Classic Load Balancer es la generación heredada. No tiene ningún superpoder moderno. **En el examen, CLB es siempre la respuesta incorrecta.** Listo.

## Funciones compartidas de ELB que suman puntos

- **Cross-zone load balancing**: sin ella, cada nodo del LB solo envía tráfico a destinos en *su propia* AZ — si AZ-a tiene 2 instancias y AZ-b tiene 8, el par de AZ-a queda saturado. Cross-zone distribuye de forma uniforme entre TODOS los destinos en TODAS las AZs. **ALB: activado por defecto, gratis. NLB: desactivado por defecto, se aplican cargos de datos entre AZs al habilitarlo.**
- **Connection draining / deregistration delay**: cuando se retira un destino (o el ASG hace scale-in), el LB detiene las solicitudes NUEVAS pero deja que las solicitudes en curso **terminen correctamente** (300 s por defecto). *"Los usuarios reciben errores durante el scale-in"* → ajustar el deregistration delay.
- **SNI (Server Name Indication)**: permite que un solo balanceador de carga aloje **múltiples certificados TLS** — el cliente indica qué nombre de host desea durante el handshake TLS y el LB sirve el certificado correspondiente. *"Alojar muchos dominios HTTPS en un solo ALB"* → SNI.
- **Terminación TLS (TLS termination)**: el LB descifra HTTPS por sí mismo (el certificado vive en el LB, normalmente desde ACM) y puede hablar HTTP plano hacia los destinos — descargando el trabajo criptográfico de tus instancias. (TLS = Transport Layer Security, el cifrado detrás de la "s" en https.)

## Auto Scaling Groups

Un ASG es una regla que dice: "mantén viva una flota de instancias, dimensionada entre estos límites, construida a partir de esta receta."

```
   Launch Template  ──►  ┌──────────── ASG ────────────┐
   (AMI, type, SG,       │  min: 2   desired: 4  max: 10│
    user data, key)      │  [EC2] [EC2] [EC2] [EC2]     │
                         │   AZ-a   AZ-a   AZ-b   AZ-b  │
                         └──────────────┬───────────────┘
                                        ▲
                             ELB spreads traffic, health-checks
```

- **Launch Template** = la receta (AMI, tipo de instancia, Security Group, user data). Las *Launch Configurations* son la versión heredada — prefiere Launch Templates.
- **min / desired / max**: el ASG siempre dirige el conteo real hacia **desired**, acotado entre min y max. Las políticas de escalado funcionan cambiando `desired`.
- Si una instancia muere, el ASG la **reemplaza automáticamente** — autorreparación gratuita.

### Políticas de escalado — empareja la palabra clave

| Política | Qué hace | Palabra clave de examen |
|---|---|---|
| **Target Tracking** | "Mantén esta métrica en este valor" (p. ej., CPU al 40%) — AWS hace los cálculos | **Más simple**, "mantener en X%" |
| **Step Scaling** | Agrega/elimina N instancias en umbrales de métricas que tú defines | Umbrales granulares |
| **Scheduled** | Escala en horarios conocidos | "**todos los lunes a las 9 a.m.**", "proceso batch de fin de mes", predecible |
| **Predictive** | Machine learning pronostica la carga y escala **por adelantado** | Patrones recurrentes, "proactivamente" |

- **Warm-up / cooldown** (por defecto **300 segundos**): tras una acción de escalado, el ASG espera antes de reaccionar otra vez a las métricas — así no interpreta una instancia que está arrancando como "todavía sobrecargada" y evita sobreescalar. *"El ASG lanza demasiadas instancias en ráfagas"* → cooldown/warm-up.

### LA trampa de los health checks (esto SALDRÁ en tu examen)

Por defecto, un ASG usa **solo comprobaciones de estado de EC2 (EC2 status checks)** — ¿está encendida la máquina virtual en sí? Pero una instancia puede estar perfectamente *encendida* mientras la aplicación dentro está caída, colgada o devolviendo errores 500. El ASG se encoge de hombros: "la VM está viva, me parece bien."

**LA trampa:** *"el balanceador de carga marca las instancias como no saludables, pero el ASG nunca las reemplaza"* → **habilitar los ELB health checks en el ASG**. Así el ASG confía en el veredicto a nivel de aplicación del LB y termina + reemplaza las instancias cuya aplicación falló.

### El patrón ASG + SQS

Arquitectura clásica de desacoplamiento: los workers en un ASG consumen trabajos desde una cola de SQS. Escala según la métrica de la cola — idealmente una **métrica personalizada de trabajo pendiente por instancia** (`ApproximateNumberOfMessagesVisible` ÷ número de instancias) con Target Tracking. *"Escalar workers según los trabajos pendientes"* → **la profundidad de la cola SQS controla al ASG**, no la CPU.

### Política de terminación (scale-in: ¿quién muere primero?)

Comportamiento por defecto: elige la AZ con más instancias (para **mantener las AZs equilibradas**), luego dentro de ella prefiere la instancia con la **Launch Template/Configuration más antigua**, y después la más cercana a la siguiente hora de facturación. Principalmente solo necesitas saber: *el scale-in por defecto mantiene equilibradas las AZs y retira primero la configuración más antigua.*

## La imagen de alta disponibilidad por capas

Dos herramientas distintas sobreviven a dos desastres distintos:

```
Route 53 (DNS)  ──►  survives a REGION dying   (DNS failover — minutes, TTL-bound)
     │
     ▼
   ELB          ──►  survives an INSTANCE dying (in-path, near-instant rerouting)
     │
     ▼
   ASG          ──►  REPLACES the dead instance (self-healing capacity)
```

**ELB es rápido, está en la ruta del tráfico y opera dentro de una Region. El failover de Route 53 está basado en DNS, es más lento y opera entre Regions.** Las arquitecturas serias usan ambos — esa es la respuesta de alta disponibilidad por capas que le encanta al examen.

## Patrones de preguntas

> *"Enrutar `/api/*` a un conjunto de servidores y `/images/*` a otro"* → **Enrutamiento basado en rutas del ALB** (solo Capa 7 ve las URLs)

> *"Un juego multijugador basado en UDP necesita baja latencia y una IP estática"* → **NLB** (el ALB no soporta UDP ni IPs estáticas)

> *"Inspeccionar todo el tráfico con una flota de firewalls/IDS de terceros"* → **Gateway Load Balancer** (GENEVE 6081, bump-in-the-wire)

> *"El LB marca las instancias como no saludables, pero el ASG no las reemplaza"* → **habilitar ELB health checks en el ASG** (por defecto solo usa EC2 status checks)

> *"El tráfico de nómina tiene picos cada fin de mes a una hora conocida"* → **Scheduled scaling** (predecible = programado)

> *"Mantener la CPU promedio al 40% con configuración mínima"* → **Target Tracking** ("mantener métrica en valor" + "más simple")

> *"Servir muchos dominios HTTPS con distintos certificados en un solo ALB"* → **SNI** (múltiples certificados TLS, un solo listener)

> *"Los clientes corporativos deben incluir direcciones IP fijas en lista blanca para tu balanceador de carga"* → **NLB con Elastic IPs** (o Global Accelerator frente a un ALB)

> *"La app detrás de un ALB necesita la IP original del cliente"* → **encabezado `X-Forwarded-For`** (un NLB la preservaría de forma nativa)

> *"Escalar workers según la cantidad de trabajos sin procesar"* → **ASG escalando según profundidad de cola SQS** (backlog por instancia)

> *"Millones de solicitudes TCP por segundo, rendimiento extremo"* → **NLB** ("millones" + "latencia ultrabaja" = Capa 4)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Enrutamiento por ruta / host / encabezado | ALB |
| HTTP, microservicios, contenedores, destino Lambda | ALB |
| AWS WAF en un balanceador de carga | ALB (solo Capa 7) |
| UDP, rendimiento extremo, millones req/s | NLB |
| IP estática / Elastic IP / lista blanca (whitelisting) | NLB (o Global Accelerator) |
| Frente de un PrivateLink endpoint service | NLB |
| Appliances de seguridad de terceros, GENEVE 6081 | GLB |
| Classic Load Balancer | Respuesta incorrecta |
| Múltiples certificados TLS, un solo LB | SNI |
| Errores durante scale-in | Deregistration delay (connection draining) |
| Tráfico desigual entre AZs | Cross-zone LB (ALB gratis/activado, NLB pago/desactivado) |
| IP del cliente detrás de un ALB | `X-Forwarded-For` |
| "Mantener CPU al X%" de forma simple | Target Tracking |
| Picos en horarios conocidos | Scheduled scaling |
| Escalado pronosticado con ML | Predictive scaling |
| El ASG ignora fallos a nivel de aplicación | Habilitar ELB health checks en el ASG |
| Escalar según acumulación de trabajos | Métrica de profundidad de cola SQS |
| Failover a nivel de instancia | ELB (en la ruta, instantáneo) |
| Failover a nivel de Region | Route 53 (DNS, más lento) |

Una capa por debajo del balanceador de carga se encuentra la red en la que vive todo — Subnets, gateways y firewalls — que es exactamente donde retoma la Sección 6 (VPC).
