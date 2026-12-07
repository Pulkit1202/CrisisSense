import type { z } from 'zod';

export class ValidationError extends Error {
  readonly issues: Array<{ path: string; message: string }>;

  constructor(zodError: z.ZodError) {
    super('Request validation failed.');
    this.name = 'ValidationError';
    this.issues = zodError.issues.map((issue) => ({
      path: issue.path.join('.') || 'body',
      message: issue.message
    }));
  }
}

export function parseWithSchema<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ValidationError(result.error);
  }
  return result.data;
}
