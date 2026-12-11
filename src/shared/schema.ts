import { z } from 'zod';

// .passthrough() keeps future upstream Codeberg fields intact during manifest compilation.
export const RawScraperSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string().default(''),
    version: z.string().default('0.0.0'),
    author: z.string().optional(),
    supportedTypes: z.array(z.string()).default([]),
    filename: z.string().min(1),
    enabled: z.boolean().default(true),
    formats: z.array(z.string()).default([]),
    logo: z.string().optional(),
    contentLanguage: z.array(z.string()).default([]),
    hasSettings: z.boolean().optional(),
    disabledPlatforms: z.array(z.string()).optional(),
  })
  .passthrough();

export const UpstreamManifestSchema = z
  .object({
    name: z.string().min(1),
    version: z.string().min(1),
    scrapers: z.array(RawScraperSchema).min(1),
  })
  .passthrough();

export const UpstreamSnapshotSchema = z.object({
  manifest: UpstreamManifestSchema,
  fetchedAt: z.number().int().nonnegative(),
});

export const ConfigModeSchema = z.enum(['include', 'exclude']);

const ScraperIdSchema = z.string().trim().min(1).max(64);

export const ConfigInputSchema = z.object({
  label: z
    .string()
    .trim()
    .max(32)
    .nullable()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  mode: ConfigModeSchema,
  scraperIds: z.array(ScraperIdSchema).max(200),
  pinnedOrder: z.array(ScraperIdSchema).max(200).optional().default([]),
  autoHideIos: z.boolean().optional().default(false),
  autoHideBdix: z.boolean().optional().default(true),
  autoHideSetup: z.boolean().optional().default(false),
});

export const ConfigRecordSchema = z.object({
  id: z.string().min(1),
  label: z.string().nullable(),
  mode: ConfigModeSchema,
  scraperIds: z.array(z.string()),
  pinnedOrder: z.array(z.string()),
  autoHideIos: z.boolean(),
  autoHideBdix: z.boolean(),
  autoHideSetup: z.boolean(),
  createdAt: z.number().int().nonnegative(),
  updatedAt: z.number().int().nonnegative(),
});

export type RawScraper = z.infer<typeof RawScraperSchema>;
export type UpstreamManifest = z.infer<typeof UpstreamManifestSchema>;
export type UpstreamSnapshot = z.infer<typeof UpstreamSnapshotSchema>;
export type ConfigMode = z.infer<typeof ConfigModeSchema>;
export type ConfigInput = z.infer<typeof ConfigInputSchema>;
export type ConfigRecord = z.infer<typeof ConfigRecordSchema>;
