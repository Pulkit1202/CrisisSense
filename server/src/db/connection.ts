import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { InMemorySqliteDatabase } from './inMemoryDb.js';
import type { DatabaseLike } from './types.js';

interface SqliteModuleLike {
  DatabaseSync: new (location: string) => DatabaseLike;
}

declare const require: ((id: string) => unknown) | undefined;

export interface OpenDatabaseOptions {
  forceMemoryFallback?: boolean;
  loadSqlite?: () => SqliteModuleLike | null;
}

function defaultLoadSqliteModule(): SqliteModuleLike | null {
  try {
    const processWithBuiltin = process as NodeJS.Process & {
      getBuiltinModule?: (id: string) => unknown;
    };
    if (typeof processWithBuiltin.getBuiltinModule === 'function') {
      const mod = processWithBuiltin.getBuiltinModule('node:sqlite') as
        | Partial<SqliteModuleLike>
        | undefined;
      if (mod && typeof mod.DatabaseSync === 'function') {
        return { DatabaseSync: mod.DatabaseSync };
      }
    }

    if (typeof import.meta !== 'undefined' && typeof import.meta.url === 'string' && import.meta.url.length > 0) {
      const esmRequire = createRequire(import.meta.url);
      const mod = esmRequire('node:sqlite') as Partial<SqliteModuleLike>;
      if (mod && typeof mod.DatabaseSync === 'function') {
        return { DatabaseSync: mod.DatabaseSync };
      }
    }

    if (typeof require === 'function') {
      const mod = require('node:sqlite') as Partial<SqliteModuleLike>;
      if (mod && typeof mod.DatabaseSync === 'function') {
        return { DatabaseSync: mod.DatabaseSync };
      }
    }

    const cwdRequire = createRequire(path.resolve(process.cwd(), 'package.json'));
    const mod = cwdRequire('node:sqlite') as Partial<SqliteModuleLike>;
    if (mod && typeof mod.DatabaseSync === 'function') {
      return { DatabaseSync: mod.DatabaseSync };
    }

    return null;
  } catch (error) {
    console.warn(
      '[CrisisSense DB] node:sqlite unavailable; using pure-JS in-memory store:',
      error instanceof Error ? error.message : String(error)
    );
    return null;
  }
}

export function openDatabase(dbPath: string, options: OpenDatabaseOptions = {}): DatabaseLike {
  if (options.forceMemoryFallback) {
    return new InMemorySqliteDatabase();
  }

  const sqliteMod = (options.loadSqlite ?? defaultLoadSqliteModule)();
  if (!sqliteMod) {
    return new InMemorySqliteDatabase();
  }

  const isMemory = dbPath === ':memory:';
  const resolvedPath = isMemory ? ':memory:' : path.resolve(dbPath);

  try {
    if (!isMemory) {
      mkdirSync(path.dirname(resolvedPath), { recursive: true });
    }

    const db = new sqliteMod.DatabaseSync(resolvedPath);
    db.exec('PRAGMA foreign_keys = ON;');

    if (!isMemory) {
      db.exec('PRAGMA journal_mode = WAL;');
    }

    return db;
  } catch (error) {
    console.warn(
      `[CrisisSense DB] Failed to initialize SQLite at '${resolvedPath}'; falling back to pure-JS in-memory store:`,
      error instanceof Error ? error.message : String(error)
    );
    return new InMemorySqliteDatabase();
  }
}
