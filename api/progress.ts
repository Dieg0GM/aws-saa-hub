import { Redis } from '@upstash/redis';

const PROGRESS_KEY = 'aws_saa_progress';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  setHeader(name: string, value: string): void;
  status(code: number): {
    json(data: unknown): void;
    end(): void;
  };
}

function getRedis(): Redis {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return Redis.fromEnv();
  }

  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    return new Redis({ url, token });
  }

  return Redis.fromEnv();
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  try {
    const redis = getRedis();

    if (req.method === 'GET') {
      const data = await redis.get<Record<string, unknown>>(PROGRESS_KEY);
      return res.status(200).json(data ?? {});
    }

    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          return res.status(400).json({ error: 'Invalid JSON body' });
        }
      }

      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ error: 'Progress payload must be a JSON object' });
      }

      const payload: Record<string, unknown> = {
        ...(body as Record<string, unknown>),
        updatedAt:
          typeof (body as Record<string, unknown>).updatedAt === 'number'
            ? (body as Record<string, unknown>).updatedAt
            : Date.now(),
      };

      await redis.set(PROGRESS_KEY, payload);
      return res.status(200).json({ ok: true, updatedAt: payload.updatedAt });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[api/progress] Redis error:', err);
    return res.status(500).json({ error: 'Failed to access Upstash Redis' });
  }
}
