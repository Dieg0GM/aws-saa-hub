# Sección 33: Transit Gateway

## La idea

¿Recuerdas VPC Peering? Conecta exactamente **dos** VPCs — un **cable 1:1** entre dos edificios. Y es **no transitivo**: si A tiene peering con B y B tiene peering con C, A aún *no puede* alcanzar a C. Cada par necesita su propio cable.

Ahora haz la matemática. La conectividad completa entre n VPCs necesita **n(n-1)/2** conexiones de peering. **10 VPCs = 45 peerings.** 25 VPCs = 300. Agrega enlaces on-premises y tendrás un plato de espagueti que nadie puede depurar.

**Transit Gateway (TGW)** es el **aeropuerto hub**. En lugar de que cada ciudad vuele directo a todas las demás ciudades, todos vuelan a través del hub. Cada VPC, VPN o enlace Direct Connect obtiene **un attachment** al TGW, y el hub enruta entre todos ellos — una **topología en estrella** con **enrutamiento transitivo** (A puede llegar a C a través del hub, sin necesidad de cable directo).

## Qué puedes adjuntar

| Attachment | Nota |
|---|---|
| **VPCs** | Miles, un attachment por cada una |
| **Site-to-Site VPN** | On-premises a través de internet |
| **Direct Connect** | Mediante un **Transit VIF** |
| **Otro TGW** | **TGW peering** para hubs entre Regions |

- **Uso compartido entre cuentas**: comparte un TGW con otras cuentas de AWS mediante **AWS RAM** (Resource Access Manager) — un solo hub para toda la organización.
- **Route Tables por attachment = segmentación.** Asigna a producción y desarrollo distintas TGW Route Tables y **producción no podrá ver a desarrollo**, aunque ambos cuelguen del mismo hub. Así es como aíslas entornos mientras sigues enrutando a todos hacia on-premises.
- **LA trampa:** **TGW es el ÚNICO servicio de AWS que soporta multicast IP.** Si ves la palabra "multicast" → la respuesta es Transit Gateway, listo.
- **Appliance mode**: mantiene ambos sentidos de un flujo de tráfico pasando por el *mismo* dispositivo de red (firewall/VPC de inspección) — la palabra clave para inspección centralizada de tráfico.

## Verificación de costos

TGW cobra **por attachment por hora + por GB procesado**. VPC Peering **no tiene cargo por hora** (solo transferencia de datos). Por lo tanto:

- **2–3 VPCs** que solo necesitan comunicarse entre sí → **VPC Peering sigue siendo la respuesta correcta** (más barato, más simple).
- **Muchas VPCs, conectividad on-premises, enrutamiento transitivo** → TGW se gana su lugar.

## TGW vs. AWS PrivateLink (repaso rápido)

- **TGW / peering = matrimonio de redes**: las redes completas se unen; todo lo enrutable puede comunicarse.
- **AWS PrivateLink = ventanilla de servicio**: expone UN servicio a través de una pequeña abertura; el consumidor ve solo ese endpoint, nada más. "Exponer un servicio a 100 VPCs de clientes, sin fusionar redes, con CIDRs superpuestos sin problema" → AWS PrivateLink, no TGW.

## Patrones de preguntas

> *"25 VPCs y un centro de datos on-premises necesitan conectividad centralizada"* → **Transit Gateway** (hub-and-spoke elimina la malla n(n-1)/2)

> *"VPC A tiene peering con B, B tiene peering con C, pero A no puede llegar a C"* → **Transit Gateway** (peering es no transitivo; TGW enruta transitivamente)

> *"Las VPCs de producción no deben comunicarse con las de desarrollo, pero todas necesitan acceso on-premises"* → **TGW con Route Tables separadas por attachment** (segmentación en el hub)

> *"La aplicación requiere multicast IP"* → **Transit Gateway** (el único servicio que lo soporta)

> *"Solo 2 VPCs necesitan comunicarse al menor costo"* → **VPC Peering** (sin costo por hora; TGW sería excesivo)

> *"Compartir el hub de red entre 50 cuentas de AWS"* → **TGW compartido mediante AWS RAM**

> *"Conectar redes hub en us-east-1 y eu-west-1"* → **TGW peering** (hub a hub entre Regions)

> *"Todo el tráfico entre VPCs debe pasar por un dispositivo firewall"* → **TGW con appliance mode** (flujos simétricos a través de la VPC de inspección)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Muchas VPCs + on-premises, hub central | Transit Gateway |
| Enrutamiento transitivo | Transit Gateway (peering no puede) |
| Explosión de peerings n(n-1)/2 | Transit Gateway |
| Multicast | Transit Gateway (el único) |
| Aislar prod/dev en el hub | TGW Route Tables |
| TGW entre cuentas | Compartir mediante AWS RAM |
| Hubs entre Regions | TGW peering |
| DX hacia TGW | Transit VIF |
| Solo 2–3 VPCs, lo más económico | VPC Peering |
| Exponer un servicio sin fusionar redes | AWS PrivateLink (no TGW) |

Con eso termina la parte de redes — ahora alejamos el zoom al máximo para ver cómo quiere AWS que *pienses* sobre la arquitectura: el Well-Architected Framework.
