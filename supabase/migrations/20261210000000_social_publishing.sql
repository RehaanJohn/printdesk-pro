-- Instagram publishing from Batsy (batsy/shop/social.py). Additive only: existing rows and the /instagram page keep working.
-- Rollback: the columns can simply be left in place; or drop them with the statements at the bottom.
ALTER TABLE public.social_posts
  ADD COLUMN IF NOT EXISTS format            TEXT    NOT NULL DEFAULT 'image',   -- image | carousel | reel | story
  ADD COLUMN IF NOT EXISTS media             JSONB   NOT NULL DEFAULT '[]'::jsonb, -- [{url, kind: image|video, alt}]
  ADD COLUMN IF NOT EXISTS hashtags          TEXT,
  ADD COLUMN IF NOT EXISTS account_id        TEXT,                                -- the Instagram professional account id
  ADD COLUMN IF NOT EXISTS scheduled_at      TIMESTAMPTZ,                         -- UTC; the post's local time is scheduled_at in tz
  ADD COLUMN IF NOT EXISTS tz                TEXT    NOT NULL DEFAULT 'Asia/Kolkata',
  ADD COLUMN IF NOT EXISTS rights_confirmed  BOOLEAN NOT NULL DEFAULT false,      -- third-party model/asset permission
  ADD COLUMN IF NOT EXISTS approval_digest   TEXT,                                -- hash of what was approved; any edit voids it
  ADD COLUMN IF NOT EXISTS approved_by       TEXT,
  ADD COLUMN IF NOT EXISTS approved_at       TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS publish_state     TEXT    NOT NULL DEFAULT '',         -- '' | queued | processing | publishing | uncertain | published | failed
  ADD COLUMN IF NOT EXISTS ig_container_id   TEXT,
  ADD COLUMN IF NOT EXISTS ig_media_id       TEXT,
  ADD COLUMN IF NOT EXISTS ig_permalink      TEXT,
  ADD COLUMN IF NOT EXISTS attempts          INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_error        TEXT,
  ADD COLUMN IF NOT EXISTS last_attempt_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS published_at      TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_social_posts_due ON public.social_posts (status, publish_state, scheduled_at);
-- One media id can belong to one post only (a duplicate publish can't be recorded twice).
CREATE UNIQUE INDEX IF NOT EXISTS uq_social_posts_ig_media ON public.social_posts (ig_media_id) WHERE ig_media_id IS NOT NULL;

-- Rollback:
--   DROP INDEX IF EXISTS uq_social_posts_ig_media; DROP INDEX IF EXISTS idx_social_posts_due;
--   ALTER TABLE public.social_posts DROP COLUMN format, DROP COLUMN media, ... (the list above)
