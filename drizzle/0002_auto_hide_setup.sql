-- Add optional auto_hide_setup guardrail column for existing databases
ALTER TABLE configs ADD COLUMN auto_hide_setup INTEGER NOT NULL DEFAULT 0 CHECK (auto_hide_setup IN (0, 1));
