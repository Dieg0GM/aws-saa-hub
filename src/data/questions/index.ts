import type { Question } from '../../types';
import q01 from './01-aws-fundamentals.json';
import q02 from './02-iam.json';
import q03 from './03-compute.json';
import q04 from './04-storage.json';
import q05 from './05-database.json';
import q06 from './06-networking.json';
import q07 from './07-security.json';
import q08 from './08-application-integration.json';
import q09 from './09-monitoring.json';
import q10 from './10-migration.json';
import q11 from './11-analytics.json';
import q12 from './12-architecture-patterns.json';
import q13 from './13-cost-optimization.json';

export const QUESTIONS: Question[] = [
  ...(q01 as Question[]),
  ...(q02 as Question[]),
  ...(q03 as Question[]),
  ...(q04 as Question[]),
  ...(q05 as Question[]),
  ...(q06 as Question[]),
  ...(q07 as Question[]),
  ...(q08 as Question[]),
  ...(q09 as Question[]),
  ...(q10 as Question[]),
  ...(q11 as Question[]),
  ...(q12 as Question[]),
  ...(q13 as Question[]),
];

export const QUESTION_MODULES: string[] = Array.from(
  new Set(QUESTIONS.map((q) => q.module))
);
