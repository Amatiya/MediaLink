-- MEDIA LINK | ميديا لينك — production database schema (PostgreSQL 15+)
-- Mirrors the tables used by the MVP's in-browser data layer (core.js → TABLES), ready for the server deployment.
-- Conventions: UUID keys, timestamptz audit columns, is_demo flag on every table so demo data can be purged in one pass.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS citext;   -- fuzzy Arabic/English search

CREATE TYPE user_role        AS ENUM ('talent','org','client','trainer','admin');
CREATE TYPE visibility_t     AS ENUM ('public','registered','private');
CREATE TYPE contact_vis_t    AS ENUM ('public','registered','hidden');
CREATE TYPE project_status_t AS ENUM ('new','receiving','reviewing','selected','in_progress','awaiting_review','completed','closed');
CREATE TYPE app_stage_t      AS ENUM ('submitted','shortlisted','interview','offer','hired','rejected');
CREATE TYPE verify_kind_t    AS ENUM ('identity','qualification','certificate','experience','ownership','organization');
CREATE TYPE review_status_t  AS ENUM ('pending','approved','rejected');

-- ───────────── Identity ─────────────
CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         citext UNIQUE NOT NULL,
  password_hash text NOT NULL,                       -- argon2id on the server
  name          text NOT NULL,
  role          user_role NOT NULL,
  org_id        uuid,
  plan          text NOT NULL DEFAULT 'talent_free',
  consent_at    timestamptz NOT NULL,                -- PDPL consent at sign-up
  suspended     boolean NOT NULL DEFAULT false,
  is_demo       boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz
);

CREATE TABLE organizations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       text NOT NULL,
  type       text NOT NULL,          -- tv, radio, press, production, agency, pr, gov, private, edu, npo
  field      text,
  city       text,
  about      text,
  website    text CHECK (website IS NULL OR website ~ '^https://'),
  contact    text,
  logo_url   text,
  verified   boolean NOT NULL DEFAULT false,
  is_client  boolean NOT NULL DEFAULT false,
  is_demo    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE users ADD CONSTRAINT users_org_fk FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE SET NULL;

CREATE TABLE skills (                -- taxonomy (seeded from core.js SKILLS)
  id          text PRIMARY KEY,
  name_ar     text NOT NULL,
  name_en     text NOT NULL,
  specialties text[] NOT NULL DEFAULT '{}'
);

CREATE TABLE profiles (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  headline           text,
  specialty          text,
  secondary          text[] NOT NULL DEFAULT '{}',
  bio                text,
  city               text,
  work_types         text[] NOT NULL DEFAULT '{}',
  expected_salary    numeric(10,2),
  project_rate       numeric(10,2),
  availability       text NOT NULL DEFAULT 'available',
  relocate           boolean NOT NULL DEFAULT false,
  student            boolean NOT NULL DEFAULT false,
  phone              text,
  links              jsonb NOT NULL DEFAULT '[]',       -- [{label,url}]
  languages          jsonb NOT NULL DEFAULT '[]',       -- [{name,level}]
  visibility         visibility_t  NOT NULL DEFAULT 'public',
  contact_visibility contact_vis_t NOT NULL DEFAULT 'registered',
  match_consent      boolean NOT NULL DEFAULT true,
  alerts             boolean NOT NULL DEFAULT true,
  is_demo            boolean NOT NULL DEFAULT false,
  updated_at         timestamptz
);

CREATE TABLE profile_skills (
  user_id  uuid REFERENCES users(id) ON DELETE CASCADE,
  skill_id text REFERENCES skills(id),
  level    smallint NOT NULL CHECK (level BETWEEN 1 AND 3),
  PRIMARY KEY (user_id, skill_id)
);

CREATE TABLE experiences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL, org text NOT NULL, start_date date NOT NULL, end_date date, description text,
  is_demo boolean NOT NULL DEFAULT false, CHECK (end_date IS NULL OR end_date >= start_date)
);
CREATE TABLE educations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  degree text NOT NULL, school text NOT NULL, year smallint, is_demo boolean NOT NULL DEFAULT false
);

-- ───────────── Portfolio ─────────────
CREATE TABLE portfolios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Portfolio', is_demo boolean NOT NULL DEFAULT false
);
CREATE TABLE media_projects (        -- one portfolio work
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id uuid REFERENCES portfolios(id) ON DELETE CASCADE,
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title        text NOT NULL,
  description  text NOT NULL,
  category     text NOT NULL CHECK (category IN ('read','visual','audio')),
  type         text NOT NULL,
  field        text,
  role         text NOT NULL,                    -- owner's declared role is mandatory
  produced_on  date,
  tools        text,
  beneficiary  text,
  url          text CHECK (url IS NULL OR url ~ '^https://'),
  file_key     text,                             -- object-storage key (S3-compatible)
  skills       text[] NOT NULL DEFAULT '{}',
  ownership    text NOT NULL DEFAULT 'declared' CHECK (ownership IN ('declared','verified')),
  status       text NOT NULL DEFAULT 'published' CHECK (status IN ('published','hidden')),
  likes        integer NOT NULL DEFAULT 0,
  is_demo      boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- ───────────── Jobs ─────────────
CREATE TABLE jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users(id), org_id uuid REFERENCES organizations(id),
  title text NOT NULL, description text NOT NULL, qualifications text,
  job_kind text NOT NULL, work_type text NOT NULL, specialty text NOT NULL,
  skills text[] NOT NULL, min_years smallint NOT NULL DEFAULT 0,
  city text, remote boolean NOT NULL DEFAULT false,
  salary_min numeric(10,2), salary_max numeric(10,2), salary_disclosed boolean NOT NULL DEFAULT false,
  deadline date NOT NULL, required_files text[] NOT NULL DEFAULT '{cv,portfolio}',
  match_weights jsonb,                              -- poster-tuned criterion weights
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stage app_stage_t NOT NULL DEFAULT 'submitted', cover text, cv_file_key text, cv_mode text,
  match_at_apply smallint, internal_notes text,
  is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, user_id)
);

-- ───────────── Marketplace ─────────────
CREATE TABLE client_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL REFERENCES users(id),
  title text NOT NULL, description text NOT NULL, content_type text NOT NULL, field text, specialty text,
  skills text[] NOT NULL, outputs text, city text, remote boolean NOT NULL DEFAULT false,
  budget_min numeric(10,2) NOT NULL, budget_max numeric(10,2) NOT NULL CHECK (budget_max >= budget_min),
  duration_days smallint NOT NULL, delivery_date date,
  status project_status_t NOT NULL DEFAULT 'new', provider_id uuid REFERENCES users(id),
  match_weights jsonb, is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES client_requests(id) ON DELETE CASCADE, user_id uuid NOT NULL REFERENCES users(id),
  price numeric(10,2) NOT NULL, days smallint NOT NULL, text text NOT NULL, work_ids uuid[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined')),
  is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (project_id, user_id)
);
CREATE TABLE contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES client_requests(id), proposal_id uuid NOT NULL REFERENCES proposals(id),
  client_id uuid NOT NULL REFERENCES users(id), provider_id uuid NOT NULL REFERENCES users(id),
  amount numeric(10,2) NOT NULL, commission numeric(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','cancelled')),
  completed_at timestamptz, is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);

-- ───────────── Academy ─────────────
CREATE TABLE instructors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bio text, expertise text[] NOT NULL DEFAULT '{}', verified boolean NOT NULL DEFAULT false, is_demo boolean NOT NULL DEFAULT false
);
CREATE TABLE courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), trainer_id uuid NOT NULL REFERENCES users(id),
  title text NOT NULL, description text, specialty text, level text, price numeric(10,2) NOT NULL DEFAULT 0,
  skills text[] NOT NULL DEFAULT '{}', lessons jsonb NOT NULL DEFAULT '[]', quiz jsonb NOT NULL DEFAULT '[]',
  live boolean NOT NULL DEFAULT false, live_at timestamptz,
  status review_status_t NOT NULL DEFAULT 'pending',           -- reviewed by admin before publishing
  is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), course_id uuid NOT NULL REFERENCES courses(id), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  done_lessons text[] NOT NULL DEFAULT '{}', quiz_score smallint, paid numeric(10,2) NOT NULL DEFAULT 0,
  certificate_id text UNIQUE, completed_at timestamptz, is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (course_id, user_id)
);
CREATE TABLE consultations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), trainer_id uuid NOT NULL REFERENCES users(id), user_id uuid NOT NULL REFERENCES users(id),
  topic text NOT NULL, requested_for timestamptz NOT NULL, status text NOT NULL DEFAULT 'requested', is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ───────────── Trust, community, communication ─────────────
CREATE TABLE reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), target_id uuid NOT NULL, target_kind text NOT NULL CHECK (target_kind IN ('talent','client','course')),
  author_id uuid NOT NULL REFERENCES users(id), contract_id uuid REFERENCES contracts(id),
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5), text text, hidden boolean NOT NULL DEFAULT false,
  is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (contract_id, author_id)                               -- one review per party per contract
);
CREATE TABLE verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind verify_kind_t NOT NULL, evidence_key text, status review_status_t NOT NULL DEFAULT 'pending',
  decided_by uuid REFERENCES users(id), note text, is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL, text text NOT NULL, team uuid[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'visible' CHECK (status IN ('visible','hidden','deleted')),
  is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE post_likes    (post_id uuid REFERENCES posts(id) ON DELETE CASCADE, user_id uuid REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY (post_id, user_id));
CREATE TABLE post_comments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), post_id uuid REFERENCES posts(id) ON DELETE CASCADE, author_id uuid REFERENCES users(id) ON DELETE CASCADE, text text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE follows (follower_id uuid REFERENCES users(id) ON DELETE CASCADE, followee_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (follower_id, followee_id));
CREATE TABLE reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), target_kind text NOT NULL, target_id uuid NOT NULL, reporter_id uuid NOT NULL REFERENCES users(id),
  reason text NOT NULL, status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','actioned','dismissed')), decided_by uuid REFERENCES users(id),
  is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, recipient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text text NOT NULL, read_at timestamptz, is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL, text text NOT NULL, link text, read_at timestamptz, is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);

-- ───────────── Money ─────────────
CREATE TABLE subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan text NOT NULL, status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','replaced','cancelled','past_due')),
  started_at timestamptz NOT NULL DEFAULT now(), renews_at timestamptz, is_demo boolean NOT NULL DEFAULT false
);
CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), kind text NOT NULL CHECK (kind IN ('subscription','project','course','ad','assessment')),
  payer_id uuid NOT NULL REFERENCES users(id), amount numeric(10,2) NOT NULL, platform_fee numeric(10,2) NOT NULL,
  contract_id uuid REFERENCES contracts(id), course_id uuid REFERENCES courses(id),
  gateway_ref text, status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','held','paid','refunded','failed')),
  is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);

-- ───────────── AI matching log ─────────────
CREATE TABLE ai_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_kind text NOT NULL CHECK (target_kind IN ('job','project')), target_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score smallint NOT NULL CHECK (score BETWEEN 0 AND 100),
  weights jsonb NOT NULL,          -- weights in force for this run
  breakdown jsonb NOT NULL,        -- [{k:criterion, s:0..1, w:weight}] — the explanation shown to users
  outcome text,                    -- selected / hired / null → feeds the "match success" KPI
  engine_version text NOT NULL DEFAULT 'rules-1.0',
  is_demo boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);

-- ───────────── Audit ─────────────
CREATE TABLE audit_log (
  id bigserial PRIMARY KEY, user_id uuid, action text NOT NULL, entity text NOT NULL, entity_id text,
  ip inet, created_at timestamptz NOT NULL DEFAULT now()
);

-- ───────────── Indexes ─────────────
CREATE INDEX ON jobs (status, created_at DESC);
CREATE INDEX ON jobs USING gin (skills);
CREATE INDEX ON client_requests (status, created_at DESC);
CREATE INDEX ON client_requests USING gin (skills);
CREATE INDEX ON media_projects (user_id) WHERE status = 'published';
CREATE INDEX ON media_projects USING gin (skills);
CREATE INDEX ON profiles (specialty, city) WHERE visibility <> 'private' AND match_consent;
CREATE INDEX ON notifications (user_id) WHERE read_at IS NULL;
CREATE INDEX ON messages (recipient_id) WHERE read_at IS NULL;
CREATE INDEX ON ai_matches (target_id, score DESC);
CREATE INDEX profiles_bio_trgm ON profiles USING gin (bio gin_trgm_ops);
CREATE INDEX media_projects_title_trgm ON media_projects USING gin (title gin_trgm_ops);

-- Purge all demo data in one transaction (mirrors the admin button in the MVP):
-- BEGIN; DELETE FROM ai_matches WHERE is_demo; ... DELETE FROM users WHERE is_demo; COMMIT;
