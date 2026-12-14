import type { GuideMeta } from '../types';

const rawGuides = import.meta.glob('./guides/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

interface GuideDef {
  filename: string;
  number: string;
  title: string;
  summary: string;
  category: string;
  categoryIcon: string;
}

export const GUIDE_CATEGORIES = [
  { id: 'index', name: 'Índice y Metodología', icon: '🧭' },
  { id: 'core', name: 'Infraestructura Core (Mayor peso)', icon: '🏗️' },
  { id: 'databases', name: 'Bases de Datos', icon: '🗄️' },
  { id: 'serverless', name: 'Serverless e Integración', icon: '⚡' },
  { id: 'networking', name: 'Redes y Edge', icon: '🌍' },
  { id: 'security', name: 'Seguridad e Identidad', icon: '🔐' },
  { id: 'governance', name: 'Monitoreo, Gestión y Costos', icon: '📊' },
  { id: 'hybrid', name: 'Almacenamiento Híbrido y Migración', icon: '📦' },
  { id: 'review', name: 'Repaso Final y Trampas del Examen', icon: '🎯' },
] as const;

const GUIDE_DEFS: GuideDef[] = [
  { filename: '00-README.md', number: '00', title: 'Índice y Orden de Estudio', summary: 'Mapa de las 37 guías temáticas ordenadas por peso en el examen SAA-C03', category: 'index', categoryIcon: '🧭' },

  { filename: '06-VPC.md', number: '06', title: 'Amazon VPC', summary: 'Subnets, NAT Gateway, Security Groups vs NACLs, VPC Endpoints, VPC Peering, Transit Gateway y PrivateLink', category: 'core', categoryIcon: '🏗️' },
  { filename: '02-S3.md', number: '02', title: 'Amazon S3', summary: 'Storage Classes, cifrado SSE-S3/SSE-KMS/SSE-C, Bucket Policies, Versioning y Object Lock', category: 'core', categoryIcon: '🏗️' },
  { filename: '03-EC2.md', number: '03', title: 'Amazon EC2', summary: 'Familias de instancias, modelos de precios (On-Demand, Reserved, Spot, Savings Plans) y Placement Groups', category: 'core', categoryIcon: '🏗️' },
  { filename: '04-EBS-EFS-InstanceStore.md', number: '04', title: 'EBS, EFS e Instance Store', summary: 'Tipos de volúmenes EBS, almacenamiento compartido EFS y almacenamiento efímero Instance Store', category: 'core', categoryIcon: '🏗️' },
  { filename: '05-ELB-AutoScaling.md', number: '05', title: 'ELB y Auto Scaling', summary: 'ALB, NLB, GWLB, políticas de Auto Scaling, Health Checks y Sticky Sessions', category: 'core', categoryIcon: '🏗️' },
  { filename: '01-IAM.md', number: '01', title: 'IAM — Identity and Access Management', summary: 'Users, Groups, IAM Roles, Policies, Permission Boundaries, SCPs, STS e IAM Identity Center', category: 'core', categoryIcon: '🏗️' },

  { filename: '09-RDS-Aurora.md', number: '09', title: 'Amazon RDS y Aurora', summary: 'Multi-AZ vs Read Replicas, Aurora Global Database, Serverless y RDS Proxy', category: 'databases', categoryIcon: '🗄️' },
  { filename: '10-DynamoDB.md', number: '10', title: 'Amazon DynamoDB', summary: 'DAX, Global Tables, DynamoDB Streams, GSI vs LSI, TTL y modos de capacidad', category: 'databases', categoryIcon: '🗄️' },
  { filename: '11-ElastiCache.md', number: '11', title: 'Amazon ElastiCache', summary: 'Redis vs Memcached, estrategias Lazy Loading vs Write-Through y sesiones', category: 'databases', categoryIcon: '🗄️' },
  { filename: '12-Other-Databases.md', number: '12', title: 'Otras Bases de Datos y Analítica', summary: 'Redshift, Athena, DocumentDB, Neptune, Timestream, QLDB, EMR, Glue y OpenSearch', category: 'databases', categoryIcon: '🗄️' },

  { filename: '13-Lambda.md', number: '13', title: 'AWS Lambda', summary: 'Límite de 15 min, concurrencia reservada/aprovisionada, acceso a VPC, Layers y Lambda@Edge', category: 'serverless', categoryIcon: '⚡' },
  { filename: '14-ECS-EKS-Fargate.md', number: '14', title: 'ECS, EKS y Fargate', summary: 'Orquestación de contenedores, Task Role vs Task Execution Role, ECR y App Runner', category: 'serverless', categoryIcon: '⚡' },
  { filename: '15-Elastic-Beanstalk.md', number: '15', title: 'AWS Elastic Beanstalk', summary: 'PaaS gestionado y políticas de despliegue (Rolling, Immutable, Blue/Green)', category: 'serverless', categoryIcon: '⚡' },
  { filename: '16-API-Gateway.md', number: '16', title: 'Amazon API Gateway', summary: 'REST vs HTTP vs WebSocket, autenticación, timeout de 29s, caché y throttling', category: 'serverless', categoryIcon: '⚡' },
  { filename: '17-SQS-SNS-Kinesis.md', number: '17', title: 'SQS, SNS y Kinesis', summary: 'Desacoplamiento, Standard vs FIFO, DLQ, Fan-out, Kinesis Data Streams y Firehose', category: 'serverless', categoryIcon: '⚡' },
  { filename: '18-EventBridge-StepFunctions.md', number: '18', title: 'EventBridge y Step Functions', summary: 'Event Buses, reglas basadas en eventos y orquestación de flujos Standard vs Express', category: 'serverless', categoryIcon: '⚡' },

  { filename: '07-Route53.md', number: '07', title: 'Amazon Route 53', summary: 'Políticas de enrutamiento DNS, Alias vs CNAME, Health Checks y Hosted Zones', category: 'networking', categoryIcon: '🌍' },
  { filename: '08-CloudFront-GlobalAccelerator.md', number: '08', title: 'CloudFront y Global Accelerator', summary: 'CDN en Edge Locations (OAC, Signed URLs) vs red global Anycast IP', category: 'networking', categoryIcon: '🌍' },
  { filename: '32-DirectConnect-VPN.md', number: '32', title: 'Direct Connect y Site-to-Site VPN', summary: 'Conectividad híbrida dedicada, VIFs, VPN CloudHub y respaldo cifrado sobre DX', category: 'networking', categoryIcon: '🌍' },
  { filename: '33-Transit-Gateway.md', number: '33', title: 'AWS Transit Gateway', summary: 'Topología hub-and-spoke transitiva entre múltiples VPCs y redes on-premises', category: 'networking', categoryIcon: '🌍' },

  { filename: '20-KMS-CloudHSM.md', number: '20', title: 'AWS KMS y CloudHSM', summary: 'Envelope Encryption, Key Policies, rotación de llaves y HSM dedicado FIPS 140-2', category: 'security', categoryIcon: '🔐' },
  { filename: '21-SecretsManager-ParameterStore.md', number: '21', title: 'Secrets Manager y Parameter Store', summary: 'Rotación automática de credenciales vs configuración jerárquica en Systems Manager', category: 'security', categoryIcon: '🔐' },
  { filename: '22-WAF-Shield-SecurityServices.md', number: '22', title: 'WAF, Shield y Servicios de Seguridad', summary: 'AWS WAF, Shield Standard/Advanced, GuardDuty, Macie, Inspector, Security Hub y Network Firewall', category: 'security', categoryIcon: '🔐' },
  { filename: '23-Cognito.md', number: '23', title: 'Amazon Cognito', summary: 'User Pools (autenticación de usuarios) vs Identity Pools (credenciales AWS temporales)', category: 'security', categoryIcon: '🔐' },
  { filename: '24-Directory-Services.md', number: '24', title: 'AWS Directory Service', summary: 'AWS Managed Microsoft AD, AD Connector y Simple AD', category: 'security', categoryIcon: '🔐' },

  { filename: '19-CloudWatch-CloudTrail-Config.md', number: '19', title: 'CloudWatch, CloudTrail y AWS Config', summary: 'Métricas y logs vs auditoría de APIs vs historial de configuración y cumplimiento', category: 'governance', categoryIcon: '📊' },
  { filename: '28-CloudFormation.md', number: '28', title: 'AWS CloudFormation', summary: 'Infraestructura como código, StackSets, Drift Detection, Change Sets y Rollbacks', category: 'governance', categoryIcon: '📊' },
  { filename: '29-Organizations-ControlTower.md', number: '29', title: 'AWS Organizations y Control Tower', summary: 'Estrategia multi-cuenta, OUs, Service Control Policies (SCPs) y Consolidated Billing', category: 'governance', categoryIcon: '📊' },
  { filename: '30-ServiceCatalog-TrustedAdvisor.md', number: '30', title: 'Service Catalog y Trusted Advisor', summary: 'Portafolios aprobados de gobernanza y recomendaciones de mejores prácticas', category: 'governance', categoryIcon: '📊' },
  { filename: '31-Cost-Management.md', number: '31', title: 'Gestión y Optimización de Costos', summary: 'Cost Explorer, AWS Budgets, Cost & Usage Reports (CUR) y Compute Optimizer', category: 'governance', categoryIcon: '📊' },

  { filename: '25-StorageGateway-DataSync-TransferFamily.md', number: '25', title: 'Storage Gateway, DataSync y Transfer Family', summary: 'Puentes híbridos S3 File/Volume/Tape Gateway, migración acelerada y SFTP/FTPS gestionado', category: 'hybrid', categoryIcon: '📦' },
  { filename: '26-FSx.md', number: '26', title: 'Familia Amazon FSx', summary: 'FSx for Windows File Server, FSx for Lustre, NetApp ONTAP y OpenZFS', category: 'hybrid', categoryIcon: '📦' },
  { filename: '27-Snow-Family.md', number: '27', title: 'AWS Snow Family', summary: 'Snowcone, Snowball Edge (Storage/Compute) y Snowmobile para transferencias offline', category: 'hybrid', categoryIcon: '📦' },

  { filename: '34-Well-Architected.md', number: '34', title: 'AWS Well-Architected Framework', summary: 'Los 6 pilares de arquitectura y cómo enmarcan las preguntas del examen', category: 'review', categoryIcon: '🎯' },
  { filename: '35-Disaster-Recovery.md', number: '35', title: 'Disaster Recovery (RPO y RTO)', summary: 'Backup & Restore, Pilot Light, Warm Standby y Multi-Site Active-Active', category: 'review', categoryIcon: '🎯' },
  { filename: '37-GapFill-Services.md', number: '37', title: 'Servicios Complementarios (Gap-Fill)', summary: 'Amazon MQ, ACM, Textract, Rekognition, SSM Session Manager, AppFlow, Backup y más', category: 'review', categoryIcon: '🎯' },
  { filename: '36-Exam-Traps-KeyPatterns.md', number: '36', title: 'Trampas del Examen y Patrones Clave', summary: '⭐ Lista definitiva de distractores frecuentes y técnica para resolver preguntas SAA-C03', category: 'review', categoryIcon: '🎯' },
];

export const GUIDES: GuideMeta[] = GUIDE_DEFS.map((def) => {
  const key = `./guides/${def.filename}`;
  const content = rawGuides[key] || `# ${def.title}\n\nContenido no encontrado.`;
  const id = def.filename.replace(/\.md$/, '').toLowerCase();
  return {
    id,
    number: def.number,
    filename: def.filename,
    title: def.title,
    summary: def.summary,
    category: def.category,
    categoryIcon: def.categoryIcon,
    content,
  };
});

export function getGuideById(id: string): GuideMeta | undefined {
  return GUIDES.find((g) => g.id === id);
}
