# Sección 36: Trampas Clásicas y Combos Imprescindibles

## La idea

El examen SAA-C03 no intenta comprobar si *has oído hablar* de los servicios — está verificando si sabes dónde están los **cables trampa**. Piensa en esta sección como el **mapa del campo minado**: cada trampa a continuación es una respuesta incorrecta que *suena* bien y aparece una y otra vez en el examen, acompañada de la verdad que la desactiva. Recorre esta lista dos veces antes del día del examen y sentirás los cables antes de pisarlos.

## La lista de grandes éxitos de trampas

| LA trampa | La verdad |
|---|---|
| "Leer desde el standby de RDS Multi-AZ para descargar consultas" | **NO** — el standby es invisible; usa **Read Replicas** para lecturas |
| "Registro CNAME en el apex de la zona (example.com)" | Los CNAME no pueden ir en el apex — usa un **registro Alias** |
| "Agregar una regla de denegación (deny) al Security Group" | Los Security Groups **no tienen reglas deny** (solo allow, con estado) — las denegaciones viven en las **NACLs** |
| "Una Subnet privada accede a S3 mediante NAT Gateway" | Funciona pero cuesta dinero — un **Gateway VPC Endpoint** es gratuito y privado |
| "Ejecutar una tarea de 20 minutos en AWS Lambda" | Lambda tiene un límite máximo de **15 minutos** — usa Fargate/AWS Batch/Step Functions |
| "Montar EFS en instancias Windows" | EFS es solo para Linux — almacenamiento compartido en Windows = **FSx for Windows File Server** |
| "Snowball importa directamente a S3 Glacier" | No — Snowball deposita en **Amazon S3**, y luego una **política de ciclo de vida (lifecycle policy)** lo mueve a Glacier |
| "El peering A↔B y B↔C permite que A llegue a C" | VPC Peering es **no transitivo** — necesitas **Transit Gateway** (o peering directo A↔C) |
| "Cifrar en el lugar una instancia RDS o volumen EBS existente sin cifrar" | Imposible en el lugar — **snapshot → copiar snapshot con cifrado → restaurar** |
| "Usar KMS para claves FIPS 140-2 Level 3 / de inquilino único (single-tenant)" | Eso es **CloudHSM** (KMS es Level 2*, multi-tenant) |
| "AWS Shield Standard detiene ataques de aplicación en capa 7" | Shield Standard es solo L3/L4 — protección L7 = **AWS WAF / Shield Advanced** |
| "Aplicar una SCP para restringir a la management account" | Las SCPs **nunca afectan a la management account** |
| "Reproducir datos de DynamoDB Streams del mes pasado" | DynamoDB Streams retiene **24 horas** — mayor retención → **Kinesis Data Streams** |
| "Asignarle una IP estática al ALB" | Los ALB no tienen IPs estáticas — **NLB** tiene IPs estáticas/Elastic IPs (o NLB delante de ALB) |
| "Agregar un LSI a una tabla DynamoDB existente" | **Los LSI solo se crean al crear la tabla** — después de creada, agrega un **GSI** |
| "Acelerar tráfico UDP con CloudFront" | CloudFront es solo HTTP(S) — aceleración UDP/TCP = **Global Accelerator** |
| "Parameter Store rota la contraseña de la BD automáticamente" | Sin rotación nativa — rotación automática = **Secrets Manager** |
| "Un solo NAT Gateway atiende todas las AZs con alta disponibilidad" | La caída de una AZ lo mata — despliega **un NAT Gateway por AZ** |
| "SNS por sí solo garantiza que los consumidores nunca pierdan mensajes" | SNS no persiste mensajes para consumidores desconectados — fan-out duradero = **SNS → SQS** |
| "Direct Connect está cifrado porque es privado" | **No está cifrado** — ejecuta una **VPN sobre DX** para cifrarlo |

## Combos imprescindibles (los sets de Lego favoritos del examen)

| Necesidad | El combo |
|---|---|
| Aplicación web serverless | **CloudFront + S3 (estático) + API Gateway + Lambda + DynamoDB** |
| Fan-out confiable | **SNS → múltiples colas SQS** (duradero, cada consumidor con su propia cola) |
| BD global de alta disponibilidad | **Aurora Global Database** (SQL) / **DynamoDB Global Tables** (NoSQL) |
| Proteger una aplicación web | **CloudFront + AWS WAF + AWS Shield + ALB** |
| Pipeline de streaming en tiempo real | **Kinesis Data Streams → Lambda → DynamoDB/S3** |
| Analítica sobre data lake | **S3 + AWS Glue (catálogo/ETL) + Athena (consultas) + QuickSight (tableros)** |
| Kit de herramientas de migración | **DataSync (archivos) + DMS (bases de datos) + DX/familia Snow (transporte)** |
| Stack de DR | **Route 53 failover + Aurora Global Database + S3 CRR** |
| Autenticación de aplicación | **Cognito User Pools (inicio de sesión) + Identity Pools (credenciales de AWS)** |

## Técnica de examen (el metajuego)

- **Lee primero la última oración** — ahí viven la pregunta real y el calificador; la historia de arriba es escenografía.
- **Elimina dos opciones** — casi toda pregunta tiene dos respuestas obviamente incorrectas. Descártalas y luego compara las sobrevivientes.
- **El calificador decide** entre dos respuestas que funcionan: **costo** → la más barata que funcione; **menor carga operativa** → la más gestionada/serverless; **alta disponibilidad** → Multi-AZ; **sobrevivir a caída de Region** → multi-Region.
- **~2 minutos por pregunta** (130 min, 65 preguntas). ¿Atascado a los 90 segundos? **Márcala para revisión y sigue adelante** — preguntas posteriores suelen refrescarte la memoria.
- **Responde todo.** No hay penalización por respuestas incorrectas; adivinar siempre es mejor que dejar en blanco.

## Patrones de preguntas

> *"Enrutar example.com (apex) hacia un ALB"* → **Registro Alias** (CNAME es ilegal en el apex)

> *"Bloquear una dirección IP maliciosa específica"* → **Regla deny en NACL** (los Security Groups no pueden denegar)

> *"Una Subnet privada necesita acceso a S3 sin costo"* → **Gateway VPC Endpoint** (NAT Gateway es el distractor de pago)

> *"Cifrar una instancia RDS existente sin cifrar"* → **Snapshot → copia cifrada → restaurar** (no existe una casilla mágica de "habilitar cifrado")

> *"Distribuir pedidos (fan-out) a inventario, facturación y envíos — ninguno puede perderse"* → **Tópico SNS → tres colas SQS** (durabilidad por consumidor)

> *"El equipo de firewall requiere IPs estáticas para el balanceador de carga"* → **Network Load Balancer** (ALB no tiene)

> *"Mejorar el rendimiento Y tener IPs estáticas para una aplicación global TCP/UDP"* → **Global Accelerator** (CloudFront no soporta UDP)

> *"Rotar credenciales de base de datos automáticamente cada 30 días"* → **Secrets Manager** (Parameter Store es el distractor)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Dominio apex | Registro Alias |
| Denegar tráfico | NACL (nunca SG) |
| Acceso gratuito a S3 desde VPC | Gateway Endpoint |
| >15 minutos | No Lambda (Fargate/AWS Batch) |
| Recurso compartido de archivos Windows | FSx for Windows File Server |
| Enrutamiento transitivo | Transit Gateway |
| Cifrar volumen/BD existente | Danza del snapshot |
| FIPS Level 3 | CloudHSM |
| Balanceador con IP estática | NLB |
| Aceleración UDP | Global Accelerator |
| Rotación automática | Secrets Manager |
| NAT de alta disponibilidad | Uno por AZ |
| Fan-out duradero | SNS → SQS |
| DX cifrado | VPN sobre DX |

Trampas mapeadas, combos memorizados — queda un último barrido: los servicios pequeños pero evaluados de relleno que aparecen por uno o dos puntos fáciles cada uno.
