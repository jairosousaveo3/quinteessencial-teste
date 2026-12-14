-- Add 'developer' to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'developer';

-- Ensure has_role is updated (it uses the enum, so this is mostly metadata)
-- The function logic remains the same.
