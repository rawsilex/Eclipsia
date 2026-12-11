import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { ConfigMode, ConfigRecord } from '../shared/schema';

export const configsTable = sqliteTable('configs', {
  id: text('id').primaryKey(),
  label: text('label'),
  mode: text('mode').$type<ConfigMode>().notNull().default('include'),
  scraperIds: text('scraper_ids').notNull(),
  pinnedOrder: text('pinned_order').notNull().default('[]'),
  autoHideIos: integer('auto_hide_ios').notNull().default(0),
  autoHideBdix: integer('auto_hide_bdix').notNull().default(1),
  autoHideSetup: integer('auto_hide_setup').notNull().default(0),
  editTokenHash: text('edit_token_hash').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

export type ConfigRow = typeof configsTable.$inferSelect;

export interface StoredConfigWithHash {
  record: ConfigRecord;
  editTokenHash: string;
}

function parseStringArray(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export function rowToConfigRecord(row: ConfigRow): ConfigRecord {
  return {
    id: row.id,
    label: row.label ?? null,
    mode: row.mode === 'exclude' ? 'exclude' : 'include',
    scraperIds: parseStringArray(row.scraperIds),
    pinnedOrder: parseStringArray(row.pinnedOrder),
    autoHideIos: row.autoHideIos === 1,
    autoHideBdix: row.autoHideBdix === 1,
    autoHideSetup: row.autoHideSetup === 1,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getConfigById(
  d1: D1Database,
  id: string,
): Promise<StoredConfigWithHash | null> {
  const db = drizzle(d1);
  const rows = await db.select().from(configsTable).where(eq(configsTable.id, id)).limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    record: rowToConfigRecord(row),
    editTokenHash: row.editTokenHash,
  };
}

export interface InsertConfigParams {
  id: string;
  label: string | null;
  mode: ConfigMode;
  scraperIds: string[];
  pinnedOrder: string[];
  autoHideIos: boolean;
  autoHideBdix: boolean;
  autoHideSetup: boolean;
  editTokenHash: string;
  now: number;
}

export async function insertConfig(
  d1: D1Database,
  params: InsertConfigParams,
): Promise<ConfigRecord> {
  const db = drizzle(d1);
  await db.insert(configsTable).values({
    id: params.id,
    label: params.label,
    mode: params.mode,
    scraperIds: JSON.stringify(params.scraperIds),
    pinnedOrder: JSON.stringify(params.pinnedOrder),
    autoHideIos: params.autoHideIos ? 1 : 0,
    autoHideBdix: params.autoHideBdix ? 1 : 0,
    autoHideSetup: params.autoHideSetup ? 1 : 0,
    editTokenHash: params.editTokenHash,
    createdAt: params.now,
    updatedAt: params.now,
  });

  return {
    id: params.id,
    label: params.label,
    mode: params.mode,
    scraperIds: params.scraperIds,
    pinnedOrder: params.pinnedOrder,
    autoHideIos: params.autoHideIos,
    autoHideBdix: params.autoHideBdix,
    autoHideSetup: params.autoHideSetup,
    createdAt: params.now,
    updatedAt: params.now,
  };
}

export interface UpdateConfigParams {
  id: string;
  label: string | null;
  mode: ConfigMode;
  scraperIds: string[];
  pinnedOrder: string[];
  autoHideIos: boolean;
  autoHideBdix: boolean;
  autoHideSetup: boolean;
  now: number;
}

export async function updateConfig(
  d1: D1Database,
  params: UpdateConfigParams,
): Promise<ConfigRecord | null> {
  const db = drizzle(d1);
  await db
    .update(configsTable)
    .set({
      label: params.label,
      mode: params.mode,
      scraperIds: JSON.stringify(params.scraperIds),
      pinnedOrder: JSON.stringify(params.pinnedOrder),
      autoHideIos: params.autoHideIos ? 1 : 0,
      autoHideBdix: params.autoHideBdix ? 1 : 0,
      autoHideSetup: params.autoHideSetup ? 1 : 0,
      updatedAt: params.now,
    })
    .where(eq(configsTable.id, params.id));

  const updated = await getConfigById(d1, params.id);
  return updated?.record ?? null;
}
