# Sección 32: Direct Connect y VPN

## La idea

Todo lo visto hasta ahora ha vivido *dentro* de AWS. Pero las empresas reales tienen una oficina, o todo un centro de datos, lleno de servidores que necesitan comunicarse con sus VPCs (Virtual Private Clouds — tus redes privadas en AWS). Esta sección trata de construir ese puente.

Tienes dos formas de conectar tu edificio con AWS. Una **Site-to-Site VPN** (Virtual Private Network) es como enviar un **camión blindado por carreteras públicas**: tus datos viajan por el internet público normal, pero envueltos en un túnel IPsec cifrado para que nadie pueda espiar el interior. Es rápida de configurar y económica, pero compartes las carreteras — ocurren atascos (latencia). **Direct Connect (DX)** es como construir **tu propia autopista privada de peaje** directamente desde tu edificio hasta AWS: una línea física de fibra dedicada. Consistente, rápida y privada — pero tarda mucho tiempo en pavimentarse.

## Site-to-Site VPN

- **Túnel IPsec cifrado a través del internet público.**
- **Tiempo de implementación: HORAS.** Económica — pagas un pequeño cargo por hora más la transferencia de datos.
- Rendimiento: aproximadamente **~1.25 Gbps por túnel**; la latencia varía porque internet es internet.
- Dos componentes, uno en cada extremo:

| Componente | Dónde vive | Qué es |
|---|---|---|
| **Virtual Private Gateway (VGW)** | Lado de AWS | El endpoint VPN adjunto a tu VPC |
| **Customer Gateway (CGW)** | Tu lado | Representa tu router/firewall on-premises |

- **Client VPN** es su primo: conecta **computadoras portátiles individuales** a una VPC — piensa en "empleados remotos trabajando desde casa", no en "conectar el centro de datos".

## Direct Connect (DX)

- **Fibra privada dedicada** desde tu ubicación hasta AWS. Nunca toca el internet público.
- **Ancho de banda consistente y baja latencia**: 1, 10 o 100 Gbps.
- **Tiempo de implementación: SEMANAS a MESES** (alguien tiene que tender fibra físicamente).
- **LA trampa:** **Direct Connect NO está cifrado de forma predeterminada.** Privado no es lo mismo que cifrado. Si una pregunta exige cifrado sobre DX, la respuesta es **ejecutar una Site-to-Site VPN sobre el enlace Direct Connect** (IPsec sobre la carretera privada).

Virtual Interfaces (VIFs) — cómo se clasifica el tráfico en la fibra:

| Tipo de VIF | Va hacia |
|---|---|
| **Private VIF** | Tu VPC |
| **Public VIF** | Servicios públicos de AWS (endpoints de S3, DynamoDB) |
| **Transit VIF** | Un Transit Gateway |

**Direct Connect Gateway** permite que **una sola conexión DX llegue a muchas VPCs en muchas Regions** — sin necesidad de tender una fibra distinta por cada VPC.

## Patrones de resiliencia

- **Failover DX + VPN** — EL patrón clásico del examen. "Necesitamos un **respaldo rentable** para nuestro Direct Connect" → agregar una **Site-to-Site VPN** en espera.
- **Dos conexiones DX** (idealmente en ubicaciones diferentes) → máxima resiliencia, máximo costo.
- **VPN ahora, DX después** — ¿necesitas conectividad esta semana mientras se instala la fibra? Empieza con VPN y haz el cambio cuando DX esté listo.

## La decisión en una sola frase

- Lo necesitas en **horas**, **económico**, **cifrado** → **Site-to-Site VPN**
- Necesitas **rendimiento consistente**, **grandes volúmenes constantes de datos**, o el cumplimiento normativo exige **"no debe atravesar el internet público"** → **Direct Connect**
- Quieres lo mejor de ambos mundos en confiabilidad → **DX principal + VPN de respaldo**

## Patrones de preguntas

> *"Transferencia de 5 TB cada noche; el rendimiento de la VPN es inconsistente"* → **Direct Connect** (fibra dedicada = rendimiento consistente para transferencias grandes y regulares)

> *"Respaldo rentable para un enlace Direct Connect existente"* → **Failover con Site-to-Site VPN** ("respaldo rentable" es el segundo nombre de la VPN)

> *"Los datos sobre Direct Connect deben estar cifrados en tránsito"* → **Site-to-Site VPN sobre la conexión DX** (DX es privado, no cifrado)

> *"Se debe conectar on-premises con AWS en cuestión de días"* → **Site-to-Site VPN** (DX tarda semanas–meses; VPN tarda horas)

> *"Las portátiles de empleados remotos necesitan acceso seguro a la VPC"* → **AWS Client VPN** (dispositivos individuales, no una sede completa)

> *"Una sola conexión Direct Connect debe llegar a VPCs en múltiples Regions"* → **Direct Connect Gateway** (una fibra, muchas VPCs/Regions)

> *"On-premises debe conectarse con AWS sin tráfico por el internet público"* → **Direct Connect** (la única opción que evita internet por completo)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Túnel cifrado, rápido, económico | Site-to-Site VPN |
| VGW + CGW | Componentes de Site-to-Site VPN (lado AWS + lado cliente) |
| Ancho de banda consistente, dedicado | Direct Connect |
| Implementación en horas | VPN |
| Implementación en semanas–meses | Direct Connect |
| Cifrar Direct Connect | VPN sobre DX |
| Respaldo rentable para DX | Site-to-Site VPN |
| Un DX → muchas VPCs/Regions | Direct Connect Gateway |
| Trabajadores remotos → VPC | Client VPN |
| Private VIF / Public VIF / Transit VIF | VPC / servicios públicos / Transit Gateway |

Ya sabes cómo se conecta UNA oficina a AWS — a continuación, qué ocurre cuando docenas de VPCs y oficinas necesitan comunicarse entre sí sin una pesadilla de cableado: Transit Gateway.
