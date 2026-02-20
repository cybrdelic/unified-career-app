CREATE TABLE IF NOT EXISTS companies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  website TEXT,
  industry TEXT,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL CHECK (source IN ('jarvis', 'jjugg', 'manual')),
  source_record_id TEXT,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  status TEXT NOT NULL CHECK (
    status IN ('lead', 'researching', 'applied', 'interview', 'offer', 'rejected', 'withdrawn', 'archived')
  ),
  location TEXT,
  remote_type TEXT NOT NULL DEFAULT 'unknown' CHECK (remote_type IN ('remote', 'hybrid', 'onsite', 'unknown')),
  url TEXT,
  salary_min INTEGER,
  salary_max INTEGER,
  applied_at TEXT,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (source, source_record_id)
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL CHECK (source IN ('jarvis', 'jjugg', 'manual')),
  source_record_id TEXT,
  application_id INTEGER REFERENCES applications(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('interview', 'follow_up', 'deadline', 'networking', 'other')),
  event_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled')),
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (source, source_record_id)
);

CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  external_id TEXT,
  title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  location TEXT,
  remote_type TEXT NOT NULL DEFAULT 'unknown' CHECK (remote_type IN ('remote', 'hybrid', 'onsite', 'unknown')),
  url TEXT,
  match_score REAL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'interested', 'applied', 'hidden', 'expired', 'archived')),
  viewed_at TEXT,
  collected_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (source, external_id, title, company_name)
);

CREATE TABLE IF NOT EXISTS founder_company_signals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  twitter_handle TEXT NOT NULL,
  display_name TEXT,
  company_name TEXT NOT NULL,
  follows_you INTEGER NOT NULL DEFAULT 1 CHECK (follows_you IN (0, 1)),
  source TEXT NOT NULL DEFAULT 'manual',
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (twitter_handle, company_name)
);

CREATE TABLE IF NOT EXISTS social_company_signals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  twitter_handle TEXT NOT NULL,
  display_name TEXT,
  company_name TEXT NOT NULL,
  role_type TEXT NOT NULL DEFAULT 'team' CHECK (
    role_type IN ('founder', 'team', 'recruiter', 'advisor', 'investor', 'unknown')
  ),
  role_title TEXT,
  follows_you INTEGER NOT NULL DEFAULT 0 CHECK (follows_you IN (0, 1)),
  company_domain TEXT,
  confidence REAL NOT NULL DEFAULT 0.7,
  source TEXT NOT NULL DEFAULT 'manual',
  evidence_url TEXT,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (twitter_handle, company_name, role_type)
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL CHECK (source IN ('jarvis', 'jjugg', 'manual')),
  source_record_id TEXT,
  name TEXT NOT NULL,
  path TEXT,
  score REAL,
  tier TEXT,
  last_commit_at TEXT,
  analysis_notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (source, source_record_id)
);

CREATE TABLE IF NOT EXISTS skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT,
  proficiency TEXT,
  source TEXT,
  evidence_json TEXT,
  last_seen_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS capture_drafts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  form_key TEXT NOT NULL UNIQUE,
  source_url TEXT NOT NULL,
  source_host TEXT,
  source_path TEXT,
  page_title TEXT,
  company_hint TEXT,
  role_hint TEXT,
  fields_json TEXT NOT NULL,
  page_context_json TEXT,
  last_seen_at TEXT DEFAULT CURRENT_TIMESTAMP,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS capture_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL CHECK (event_type IN ('draft_saved', 'draft_loaded', 'form_submitted', 'application_created')),
  form_key TEXT,
  source_url TEXT,
  payload_json TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS automation_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('running', 'completed', 'failed')),
  started_at TEXT DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  summary_json TEXT,
  error TEXT
);

CREATE TABLE IF NOT EXISTS automation_run_steps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id INTEGER NOT NULL REFERENCES automation_runs(id) ON DELETE CASCADE,
  step_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('running', 'completed', 'failed', 'skipped')),
  started_at TEXT DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  output TEXT
);

CREATE TABLE IF NOT EXISTS resumes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  full_name TEXT,
  target_role TEXT,
  location TEXT,
  email TEXT,
  phone TEXT,
  website TEXT,
  github_url TEXT,
  linkedin_url TEXT,
  summary TEXT,
  skills_json TEXT NOT NULL DEFAULT '[]',
  experience_json TEXT NOT NULL DEFAULT '[]',
  projects_json TEXT NOT NULL DEFAULT '[]',
  education_json TEXT NOT NULL DEFAULT '[]',
  github_context_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_company_id ON applications(company_id);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_jobs_score ON jobs(match_score DESC);
CREATE INDEX IF NOT EXISTS idx_founder_company_signals_company ON founder_company_signals(company_name);
CREATE INDEX IF NOT EXISTS idx_founder_company_signals_follows_you ON founder_company_signals(follows_you);
CREATE INDEX IF NOT EXISTS idx_social_company_signals_company ON social_company_signals(company_name);
CREATE INDEX IF NOT EXISTS idx_social_company_signals_follows_you ON social_company_signals(follows_you);
CREATE INDEX IF NOT EXISTS idx_social_company_signals_domain ON social_company_signals(company_domain);
CREATE INDEX IF NOT EXISTS idx_projects_score ON projects(score DESC);
CREATE INDEX IF NOT EXISTS idx_capture_drafts_last_seen ON capture_drafts(last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_capture_events_created_at ON capture_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_automation_runs_started_at ON automation_runs(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_automation_steps_run_id ON automation_run_steps(run_id);
CREATE INDEX IF NOT EXISTS idx_resumes_updated_at ON resumes(updated_at DESC);
