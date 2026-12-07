export type SqlParam = null | number | bigint | string | NodeJS.ArrayBufferView;
export type SqlRow = Record<string, unknown>;

export interface StatementLike {
  all(...params: SqlParam[]): SqlRow[];
  get(...params: SqlParam[]): SqlRow | undefined;
  run(...params: SqlParam[]): { changes: number | bigint; lastInsertRowid?: number | bigint };
}

export interface DatabaseLike {
  exec(sql: string): void;
  prepare(sql: string): StatementLike;
  close(): void;
  readonly dialect?: 'sqlite' | 'memory';
}
