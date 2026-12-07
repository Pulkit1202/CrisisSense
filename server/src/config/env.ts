import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  DB_PATH: z.string().optional(),
  AI_PROVIDER: z.enum(['none', 'gemini', 'openai']).default('none'),
  AI_API_KEY: z.string().optional().default(''),
  AI_MODEL: z.string().optional().default('')
});

export type EnvConfig = Omit<z.infer<typeof envSchema>, 'DB_PATH'> & { DB_PATH: string };

export function isServerlessRuntime(
  source: Record<string, string | undefined> = process.env
): boolean {
  return Boolean(
    source.LAMBDA_TASK_ROOT ||
      source.NETLIFY ||
      process.env.LAMBDA_TASK_ROOT ||
      process.env.NETLIFY
  );
}

export function loadEnv(source: Record<string, string | undefined> = process.env): EnvConfig {
  const parsed = envSchema.parse(source);
  const defaultDbPath = isServerlessRuntime(source)
    ? '/tmp/crisissense.sqlite'
    : './server/data/crisissense.sqlite';
  const dbPath =
    parsed.DB_PATH && parsed.DB_PATH.trim().length > 0 ? parsed.DB_PATH : defaultDbPath;

  return {
    ...parsed,
    DB_PATH: dbPath
  };
}
