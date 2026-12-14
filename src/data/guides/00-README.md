# Guías temáticas SAA-C03 — Índice de estudio

37 guías temáticas autocontenidas para el examen AWS Solutions Architect Associate (SAA-C03). Cada archivo sigue el mismo patrón:

1. **La idea** — el servicio explicado desde cero con una analogía del mundo real
2. **Conceptos fundamentales** — los datos evaluados en el examen, cifras, tablas y avisos explícitos de "LA trampa"
3. **Patrones de preguntas** — escenarios realistas de examen con respuestas y las palabras clave señal que los resuelven
4. **Tarjeta de bolsillo** — una tabla de palabra clave → respuesta para repaso rápido

## Orden de lectura sugerido (agrupado por peso en el examen)

### 🏗️ Infraestructura central (la más evaluada — empieza por aquí)
| # | Guía | Domina las preguntas sobre |
|---|---|---|
| 06 | [VPC](06-VPC.md) | Subnets, NAT, Security Groups vs NACLs, VPC Endpoints, VPC Peering/Transit Gateway/PrivateLink |
| 02 | [S3](02-S3.md) | clases de almacenamiento, cifrado, S3 Object Lock |
| 03 | [EC2](03-EC2.md) | familias de instancias, opciones de compra, Placement Groups |
| 04 | [EBS, EFS & Instance Store](04-EBS-EFS-InstanceStore.md) | tipos de volúmenes, almacenamiento compartido, almacenamiento efímero |
| 05 | [ELB & Auto Scaling](05-ELB-AutoScaling.md) | ALB/NLB/GLB, políticas de escalado |
| 01 | [IAM](01-IAM.md) | IAM Roles, IAM Policies, SCPs, STS |

### 🗄️ Bases de datos
| # | Guía | |
|---|---|---|
| 09 | [RDS & Aurora](09-RDS-Aurora.md) | Multi-AZ vs Read Replicas (la pregunta n.º 1 de bases de datos) |
| 10 | [DynamoDB](10-DynamoDB.md) | DAX, Global Tables, DynamoDB Streams, GSI/LSI |
| 11 | [ElastiCache](11-ElastiCache.md) | Redis vs Memcached, estrategias de caché |
| 12 | [Otras bases de datos](12-Other-Databases.md) | el zoológico de palabras clave: Redshift, Athena, Neptune, QLDB… |

### ⚡ Serverless e integración de aplicaciones
| # | Guía | |
|---|---|---|
| 13 | [Lambda](13-Lambda.md) | límite de 15 min, concurrencia, acceso a VPC |
| 14 | [ECS, EKS & Fargate](14-ECS-EKS-Fargate.md) | contenedores, los dos roles |
| 15 | [Elastic Beanstalk](15-Elastic-Beanstalk.md) | políticas de despliegue |
| 16 | [API Gateway](16-API-Gateway.md) | trío de autenticación, timeout de 29 s, throttling |
| 17 | [SQS, SNS & Kinesis](17-SQS-SNS-Kinesis.md) | desacoplamiento — la mayor fuente individual de preguntas |
| 18 | [EventBridge & Step Functions](18-EventBridge-StepFunctions.md) | eventos, flujos de trabajo |

### 🌍 Redes y borde (edge)
| # | Guía | |
|---|---|---|
| 07 | [Route 53](07-Route53.md) | políticas de enrutamiento, Alias vs CNAME |
| 08 | [CloudFront & Global Accelerator](08-CloudFront-GlobalAccelerator.md) | CDN vs red troncal (backbone) |
| 32 | [Direct Connect & VPN](32-DirectConnect-VPN.md) | conectividad híbrida |
| 33 | [Transit Gateway](33-Transit-Gateway.md) | arquitectura hub-and-spoke |

### 🔐 Seguridad e identidad
| # | Guía | |
|---|---|---|
| 20 | [KMS & CloudHSM](20-KMS-CloudHSM.md) | claves de cifrado |
| 21 | [Secrets Manager & Parameter Store](21-SecretsManager-ParameterStore.md) | rotación |
| 22 | [WAF, Shield & Security Services](22-WAF-Shield-SecurityServices.md) | + el zoológico de GuardDuty/Macie/Inspector |
| 23 | [Cognito](23-Cognito.md) | User Pools vs Identity Pools |
| 24 | [Directory Services](24-Directory-Services.md) | Managed AD / AD Connector / Simple AD |

### 📊 Monitoreo, gestión y gobernanza
| # | Guía | |
|---|---|---|
| 19 | [CloudWatch, CloudTrail & Config](19-CloudWatch-CloudTrail-Config.md) | quién vigila qué |
| 28 | [CloudFormation](28-CloudFormation.md) | IaC |
| 29 | [Organizations & Control Tower](29-Organizations-ControlTower.md) | SCPs, arquitectura multicuenta |
| 30 | [Service Catalog & Trusted Advisor](30-ServiceCatalog-TrustedAdvisor.md) | herramientas de gobernanza |
| 31 | [Cost Management](31-Cost-Management.md) | Cost Explorer / AWS Budgets / CUR |

### 📦 Almacenamiento híbrido y migración
| # | Guía | |
|---|---|---|
| 25 | [Storage Gateway, DataSync & Transfer Family](25-StorageGateway-DataSync-TransferFamily.md) | puentes híbridos |
| 26 | [Familia FSx](26-FSx.md) | Windows / Lustre / ONTAP / OpenZFS |
| 27 | [Familia Snow](27-Snow-Family.md) | transferencia sin conexión |

### 🎯 Repaso final (léelo al final y la mañana del examen)
| # | Guía | |
|---|---|---|
| 34 | [Well-Architected Framework](34-Well-Architected.md) | los 6 pilares como marco de las preguntas |
| 35 | [Disaster Recovery](35-Disaster-Recovery.md) | RPO/RTO, las 4 estrategias |
| 37 | [Servicios complementarios](37-GapFill-Services.md) | Amazon MQ, ACM, Textract, SSM… los servicios de 1 pregunta |
| 36 | [Trampas del examen y patrones clave](36-Exam-Traps-KeyPatterns.md) | ⭐ la lista de trampas más frecuentes + técnica de examen |

## Cómo usar estas guías
1. **Primera pasada:** lee en el orden sugerido arriba — las analogías hacen el trabajo pesado.
2. **Segunda pasada:** tapa la columna derecha de las tarjetas de bolsillo y ponte a prueba a partir de las palabras clave.
3. **Después de los exámenes de práctica:** por cada fallo, vuelve a la sección "Patrones de preguntas" de ese tema — las explicaciones muestran qué palabras señal pasaste por alto.
4. **La mañana del examen:** repasa únicamente la guía 36 (trampas) y la tarjeta de bolsillo de cada guía. Nada nuevo el día del examen.
