import type { DiagramModuleMeta } from '../types';

const rawDiagrams = import.meta.glob('./diagrams/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

interface DiagramDef {
  filename: string;
  number: string;
  title: string;
  description: string;
}

const DIAGRAM_DEFS: DiagramDef[] = [
  { filename: '01-AWS-Fundamentals.md', number: '01', title: 'AWS Fundamentals', description: 'Infraestructura global, Regions, Availability Zones, Edge Locations y Shared Responsibility Model' },
  { filename: '02-IAM.md', number: '02', title: 'IAM', description: 'Flujo de evaluación de políticas, STS AssumeRole, acceso Cross-Account y federación SSO' },
  { filename: '03-Compute.md', number: '03', title: 'Compute', description: 'EC2, Auto Scaling Groups, ELB, AWS Lambda, ECS, EKS y AWS Fargate' },
  { filename: '04-Storage.md', number: '04', title: 'Storage', description: 'S3 Storage Classes, replicación, EBS, EFS, FSx y Storage Gateway' },
  { filename: '05-Database.md', number: '05', title: 'Database', description: 'RDS Multi-AZ, Read Replicas, Aurora, DynamoDB, ElastiCache y Redshift' },
  { filename: '06-Networking.md', number: '06', title: 'Networking', description: 'Arquitectura VPC, Subnets, NAT, VPC Peering, Transit Gateway, Direct Connect, Route 53 y CloudFront' },
  { filename: '07-Security.md', number: '07', title: 'Security', description: 'KMS Envelope Encryption, WAF, Shield, Cognito, Secrets Manager y GuardDuty' },
  { filename: '08-Application-Integration.md', number: '08', title: 'Application Integration', description: 'SQS, SNS Fan-out, Kinesis, EventBridge, Step Functions y API Gateway' },
  { filename: '09-Monitoring.md', number: '09', title: 'Monitoring', description: 'CloudWatch, CloudTrail, AWS Config, X-Ray y Systems Manager' },
  { filename: '10-Migration.md', number: '10', title: 'Migration', description: 'Estrategias 7 Rs, AWS DMS, DataSync, Snow Family y Application Migration Service (MGN)' },
  { filename: '11-Analytics.md', number: '11', title: 'Analytics', description: 'Data Lakes en S3, Athena, AWS Glue, EMR, Kinesis, QuickSight y OpenSearch' },
  { filename: '12-Architecture-Patterns.md', number: '12', title: 'Architecture Patterns', description: 'Alta disponibilidad, Disaster Recovery, arquitecturas Serverless, Microservices y Event-Driven' },
  { filename: '13-Cost-Optimization.md', number: '13', title: 'Cost Optimization', description: 'Savings Plans, Reserved vs Spot Instances, optimización de almacenamiento y transferencia de datos' },
];

export const DIAGRAM_MODULES: DiagramModuleMeta[] = DIAGRAM_DEFS.map((def) => {
  const key = `./diagrams/${def.filename}`;
  const content = rawDiagrams[key] || `# ${def.title}\n\nDiagramas no encontrados.`;
  const diagramCount = (content.match(/```mermaid/g) || []).length;
  const id = def.filename.replace(/\.md$/, '').toLowerCase();
  return {
    id,
    number: def.number,
    filename: def.filename,
    title: def.title,
    description: def.description,
    content,
    diagramCount,
  };
});

export function getDiagramModuleById(id: string): DiagramModuleMeta | undefined {
  return DIAGRAM_MODULES.find((d) => d.id === id);
}
