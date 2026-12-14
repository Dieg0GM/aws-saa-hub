# Sección 6: VPC — Virtual Private Cloud

## La idea

Una VPC es tu propia **parcela privada y cercada dentro de la nube de AWS** — una red que te pertenece por completo. Piénsalo como comprar un terreno en una gran ciudad: decides el trazado de las calles (rangos de IP), construyes habitaciones (Subnets), decides qué habitaciones tienen puertas a la calle (acceso a internet) y contratas guardias para verificar quién entra y sale (Security Groups y Network ACLs). Nada entra ni sale a menos que *tú* hayas construido una puerta para ello.

Este es el **tema más grande del examen SAA-C03** — las preguntas de redes están por todas partes y se resuelven muy bien por patrones una vez que el modelo mental encaja. Así que construyámoslo.

## Cajas dentro de cajas

Todo en el mundo de VPC se anida:

```
┌──────────────── AWS Region (e.g., us-east-1) ────────────────┐
│  ┌──────────────── VPC  10.0.0.0/16 ────────────────────┐    │
│  │  ┌──── AZ-a ──────────────┐  ┌──── AZ-b ───────────┐ │    │
│  │  │ Public subnet          │  │ Public subnet       │ │    │
│  │  │  10.0.1.0/24           │  │  10.0.2.0/24        │ │    │
│  │  │  [web EC2]  [NAT GW]   │  │  [web EC2] [NAT GW] │ │    │
│  │  ├────────────────────────┤  ├─────────────────────┤ │    │
│  │  │ Private subnet         │  │ Private subnet      │ │    │
│  │  │  10.0.11.0/24          │  │  10.0.12.0/24       │ │    │
│  │  │  [app EC2]  [database] │  │  [app EC2] [db]     │ │    │
│  │  └────────────────────────┘  └─────────────────────┘ │    │
│  │            ▲ Internet Gateway (IGW) — the front door  │    │
│  └────────────┼──────────────────────────────────────────┘    │
└───────────────┼───────────────────────────────────────────────┘
                ▼  Internet
```

- **Region > VPC > Subnets > instancias.** Una VPC vive en UNA Region; una **Subnet vive en UNA Availability Zone** (así que multi-AZ = múltiples Subnets).
- **Las Route Tables son las señales de tránsito.** Cada Subnet tiene una Route Table que dice "el tráfico para X va por Y". Cambia las señales, cambia la red.

## Pública vs privada: todo depende de la ruta

- Un **Internet Gateway (IGW)** es la **puerta principal bidireccional** de la VPC — el tráfico puede salir Y el internet puede entrar (hacia IPs públicas).
- **LA definición** — memoriza esto exactamente: una Subnet es **pública** si su Route Table tiene una ruta hacia el IGW (`0.0.0.0/0 → igw-xxx`). Sin ruta al IGW = **privada**. Eso es todo. No es el nombre, no son las IPs — es la ruta.

### NAT Gateway — la puerta solo de salida

Las instancias privadas igual necesitan descargar parches y llamar a APIs externas. Entra el **NAT Gateway** (Network Address Translation). Imagina a una **recepcionista que envía cartas por todos en el edificio**: toma tu carta, **cambia el remitente por la dirección de recepción del edificio** y **recuerda quién la pidió** — de modo que cuando llega la respuesta, se la entrega a la persona correcta. Pero un desconocido no puede llegar y enviar una carta *HACIA ADENTRO* para ti; si nadie adentro la pidió, la tira a la basura.

Eso es NAT: **las instancias privadas pueden iniciar conexiones salientes hacia internet; internet nunca puede iniciar conexiones entrantes.**

Fija estos datos:

- El NAT Gateway **vive EN una Subnet pública** — necesita la ruta hacia el IGW para llegar a internet. Las Subnets privadas luego enrutan `0.0.0.0/0 → nat-xxx`.
- Un NAT Gateway es **por AZ**. **LA trampa:** un solo NAT Gateway compartido por todas las AZs = un punto único de fallo oculto — si su AZ muere, todas las Subnets privadas pierden internet. *"Hacer que NAT sea altamente disponible"* → **un NAT Gateway por AZ**, y cada Subnet privada enrutando hacia su NAT local.
- NAT Gateway es **gestionado, escala automáticamente (hasta ~45–100 Gbps), no tiene Security Groups** y se cobra por hora + por GB.
- **NAT Instance** = la versión heredada hecha a mano: una instancia EC2 haciendo NAT. SÍ puede tener un Security Group, tú la gestionas/parcheas/dimensionas, y — LA respuesta de NAT Instance — debes **deshabilitar la comprobación de origen/destino (source/destination check)** en ella (EC2 normalmente descarta tráfico que no está dirigido a sí misma; un NAT reenvía tráfico de otros, así que esa comprobación debe quitarse).
- IPv6 no tiene NAT (toda dirección IPv6 es pública). El equivalente en IPv6 de "solo saliente" es el **Egress-Only Internet Gateway**. *"Instancias IPv6 necesitan internet saliente pero no entrante"* → Egress-Only Internet Gateway.

## Esenciales de CIDR

La notación CIDR (Classless Inter-Domain Routing) como `10.0.0.0/16` significa "los primeros 16 bits son fijos; el resto es tuyo" — `/16` ≈ 65,536 direcciones, `/24` = 256.

- El CIDR de una VPC puede ir de **/16 (el más grande) a /28 (el más pequeño)**.
- **AWS reserva 5 direcciones IP en cada Subnet** (red, router, DNS, futuro, broadcast) — un `/24` te da 251 utilizables, no 256.
- **Regla de no solapamiento (No-overlap rule)**: las VPCs que quieras conectar (VPC Peering, Transit Gateway, VPN hacia on-premises) deben tener **CIDRs que no se solapen**. Planifica los rangos desde el inicio; no puedes hacer peering entre `10.0.0.0/16` y `10.0.0.0/16`.

## Los dos guardias: Security Groups vs Network ACLs

Dos firewalls, puestos distintos, memorias distintas:

| | Security Group (SG) | Network ACL (NACL) |
|---|---|---|
| Protege | La **instancia** (su interfaz de red) | El límite de la **Subnet** |
| Estado | **STATEFUL** (con estado) — recuerda | **STATELESS** (sin estado) — sin memoria |
| Reglas | **Solo Allow** (denegación implícita por defecto) | Allow **y DENY** |
| Orden | Todas las reglas se evalúan en conjunto | **Numeradas**, de menor a mayor, gana la primera coincidencia |
| Puede referenciar | **Otros Security Groups** | Solo bloques CIDR |

- **Stateful** = una recepcionista **con memoria**: si dejó salir tu solicitud, deja entrar automáticamente la respuesta. Con Security Groups nunca escribes una regla para el tráfico de retorno.
- **Stateless** = un guardia en la reja **sin memoria**: revisó la solicitud saliente, pero la respuesta es un completo extraño para él — necesita su **propia regla explícita**. Las respuestas regresan por **puertos efímeros (1024–65535)**, así que las NACLs necesitan una regla Allow de salida (y de entrada, para la dirección inversa) para ese rango. **LA trampa:** *"las solicitudes salen pero las respuestas nunca regresan"* → **a la NACL le falta la regla saliente de puertos efímeros**.
- **Referencia entre Security Groups**: en lugar de IPs, una regla de SG puede decir "permitir el puerto 3306 **desde el Security Group de la capa de aplicación**". *"Solo los servidores de aplicación pueden llegar a la base de datos"* → **el SG de la BD permite tráfico entrante desde el SG de la aplicación** — elegante, sobrevive a cambios de IP.
- Los Security Groups **no pueden denegar**. **LA trampa:** *"bloquear el tráfico de una IP maliciosa específica"* → **regla DENY en NACL** (un SG físicamente no tiene botón de denegar).

## VPC Endpoints — pasillos privados hacia servicios de AWS

Normalmente, una instancia privada que llama a Amazon S3 saldría por NAT → internet → S3. Desperdiciado y expuesto. Los VPC Endpoints te permiten llegar a servicios de AWS **sin salir de la red de AWS**:

| | Gateway Endpoint | Interface Endpoint (AWS PrivateLink) |
|---|---|---|
| Servicios | **SOLO S3 y DynamoDB** | Casi **cualquier** servicio de AWS (+ SaaS) |
| Costo | **GRATIS** | De pago (por hora + por GB) |
| Cómo | Una **entrada en la Route Table** | Una **ENI** (tarjeta de red privada) en tu Subnet |
| Alcance | **Solo local en la VPC** — NO usable desde VPCs con peering ni on-premises | **SÍ es alcanzable** sobre VPC Peering / Transit Gateway / VPN |

- *"Una EC2 privada necesita llegar a S3, de la forma más barata / más segura"* → **Gateway Endpoint**, NO un NAT Gateway. (NAT cobra por GB; los Gateway Endpoints son gratuitos.) Esta pregunta está prácticamente garantizada.
- Como los Interface Endpoints funcionan a través de peering/TGW/VPN, el **patrón de endpoints centralizados** los coloca en una VPC compartida para que los usen muchas VPCs. Y sí — existe un **Interface Endpoint para S3** específicamente para el caso de *"servidores on-premises necesitan acceso privado a S3"*, ya que al Gateway Endpoint no se puede llegar desde on-premises.

## Conectar VPCs: tres herramientas muy diferentes

### VPC Peering — un cable 1:1

Un enlace privado directo entre exactamente dos VPCs (funciona entre cuentas y entre Regions).

- **NO es transitivo**: A↔B y B↔C NO te da A↔C. Cada par necesita su propio peering + entradas en las Route Tables.
- **No se permite solapamiento de CIDR.**
- Barato (gratis de crear; pagas transferencia de datos). Genial para **2–3 VPCs**.
- La matemática de la malla lo mata: una malla completa de *n* VPCs = **n(n−1)/2** conexiones. **10 VPCs = 45 peerings.** 25 VPCs = 300. Nadie administra eso → …

### Transit Gateway (TGW) — el nodo central (hub)

Un enrutador regional **hub-and-spoke**: adjunta VPCs, **Site-to-Site VPNs y Direct Connect**, y todo puede comunicarse **transitivamente** a través del hub — un solo adjunto por VPC en lugar de una malla.

- Compártelo **entre cuentas con AWS RAM** (Resource Access Manager).
- **Haz peering de Transit Gateways entre Regions** para una red global.
- El **único servicio de AWS que soporta multicast**.
- **Route Tables por adjunto** te permiten segmentar: p. ej., las VPCs de producción no pueden llegar a las VPCs de desarrollo aunque ambas cuelguen del mismo hub.
- Palabra clave: *"muchas VPCs (y/o on-premises) necesitan comunicarse, mínima gestión"* → **Transit Gateway**. "Muchas" empieza alrededor de 4+; con 25 ni siquiera hay duda.

### AWS PrivateLink — una ventanilla de servicio, no un matrimonio de redes

VPC Peering y Transit Gateway **fusionan redes** — todo puede llegar a todo. AWS PrivateLink, en cambio, abre **una sola ventanilla de servicio**: el proveedor pone un **NLB** frente a su app y crea un **endpoint service**; los consumidores crean un **Interface Endpoint** en su propia VPC y acceden a *ese único servicio, en una sola dirección, y a nada más*.

- **Los CIDRs solapados no son problema** (no hay enrutamiento entre redes — es solo una ENI).
- Escala a **miles de VPCs consumidoras** sin desbordar las Route Tables.
- Palabras clave: *"un proveedor SaaS expone un servicio a muchas VPCs de clientes"*, *"un socio debe acceder SOLO a una API, no a toda nuestra red"* → **AWS PrivateLink**.

Selector rápido: **2–3 VPCs, acceso completo de red → VPC Peering. Muchas VPCs + VPN/Direct Connect, transitivo → Transit Gateway. Exponer un servicio, sin fusionar redes, CIDRs solapados → AWS PrivateLink.**

## Observabilidad y acceso de administración

- **VPC Flow Logs** capturan **metadatos** del tráfico — IP origen/destino, puerto, protocolo, **ACCEPT o REJECT** — hacia CloudWatch Logs o Amazon S3. No el contenido de los paquetes. Úsalo para *"¿por qué está fallando esta conexión?"* (busca REJECTs → un SG/NACL está bloqueando) y análisis de seguridad. ¿Necesitas los **paquetes completos**? Eso es **Traffic Mirroring** (copia los paquetes a un appliance de inspección).
- **Bastion host** = una **instancia EC2 de salto hecha a mano en una Subnet pública**: te conectas por SSH a ella y luego saltas a las instancias privadas. Tú la construyes, parcheas y proteges. La cadena de Security Groups: el SG del bastion permite puerto 22 **solo desde tu IP corporativa**; el SG de las instancias privadas permite puerto 22 **desde el SG del bastion**.
- **SSM Session Manager** = la respuesta moderna: acceso de shell a través del agente de Systems Manager — **sin puerto 22 abierto, sin IP pública, sin bastion, cada sesión registrada** (CloudTrail/S3). El desempate clave: *"la forma MÁS segura de administrar instancias privadas"* → **Session Manager**, no un bastion.
- **VPC Sharing (mediante AWS RAM)**: una cuenta es dueña de la VPC, otras cuentas lanzan recursos en sus Subnets — **muchas cuentas, una sola red**, sin necesidad de peering. *"Equipo central de redes, cuentas de aplicación despliegan en Subnets compartidas"* → VPC Sharing.

## Patrones de preguntas

> *"Bloquear todo el tráfico proveniente de una dirección IP específica"* → **Regla DENY en NACL** (los Security Groups no pueden denegar)

> *"Solo la capa de aplicación puede conectarse a la base de datos"* → **El Security Group de la BD permite tráfico entrante desde el SG de la capa de aplicación** (referencia de SG a SG)

> *"Una EC2 privada debe acceder a S3 de forma privada al menor costo"* → **Gateway VPC Endpoint** (gratis — NAT Gateway es el señuelo caro)

> *"25 VPCs más on-premises mediante VPN deben comunicarse todas entre sí"* → **Transit Gateway** (la malla de peering = 300 conexiones; TGW es el hub)

> *"Exponer una aplicación a la VPC de un socio; los rangos CIDR se solapan"* → **AWS PrivateLink** (NLB + endpoint service; el solapamiento no importa)

> *"Un solo NAT Gateway — hacer el diseño altamente disponible"* → **Un NAT Gateway por AZ**, con cada Subnet privada enrutando a su NAT local

> *"Las instancias privadas necesitan descargar actualizaciones del sistema operativo"* → **NAT Gateway en la Subnet pública** + ruta privada `0.0.0.0/0 → NAT`

> *"La forma más segura para que los administradores accedan a instancias privadas"* → **SSM Session Manager** (sin puerto 22, sin bastion, completamente registrado)

> *"Determinar por qué se está rechazando el tráfico hacia una instancia"* → **VPC Flow Logs** (los metadatos muestran ACCEPT/REJECT; paquetes completos = Traffic Mirroring)

> *"Instancias solo IPv6 necesitan internet saliente, sin tráfico entrante"* → **Egress-Only Internet Gateway** (el "NAT" de IPv6)

> *"Una NAT Instance dejó de reenviar tráfico"* → **Deshabilitar el source/destination check**

> *"Las solicitudes salientes funcionan pero las respuestas nunca llegan"* → **A la NACL le falta la regla saliente para puertos efímeros (1024–65535)** (¡es stateless!)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Definición de Subnet pública | Ruta hacia el Internet Gateway (IGW) |
| Internet solo saliente para Subnet privada | NAT Gateway (en una Subnet pública) |
| Alta disponibilidad de NAT | Un NAT Gateway por AZ |
| Solución para NAT Instance | Deshabilitar source/dest check |
| Solo saliente en IPv6 | Egress-Only Internet Gateway |
| IPs reservadas por Subnet | 5 |
| Tamaño de CIDR de VPC | `/16` a `/28` |
| Bloquear una IP específica | Network ACL (regla DENY) |
| Stateful / nivel de instancia | Security Group |
| Stateless / nivel de Subnet / puertos efímeros | Network ACL (NACL) |
| Control de acceso entre capas | SG referenciando a otro SG |
| S3/DynamoDB privado + gratis | Gateway Endpoint |
| Endpoint alcanzable desde on-prem / VPC con peering | Interface Endpoint (AWS PrivateLink) |
| 2–3 VPCs, acceso completo | VPC Peering (¡no es transitivo!) |
| Muchas VPCs + VPN/Direct Connect, hub transitivo | Transit Gateway (RAM para compartir, único con multicast) |
| Un servicio, CIDRs solapados, SaaS | AWS PrivateLink (NLB + endpoint service) |
| Metadatos de tráfico, accept/reject | VPC Flow Logs |
| Captura completa de paquetes | Traffic Mirroring |
| Acceso administrativo más seguro | SSM Session Manager |
| Una red, muchas cuentas | VPC Sharing mediante AWS RAM |

Ahora dominas la red — a continuación vienen los caminos que llevan hacia ella desde el mundo exterior: Route 53, Direct Connect y Site-to-Site VPN, junto con los balanceadores de carga de la Sección 5 que vigilan sus puertas públicas.
