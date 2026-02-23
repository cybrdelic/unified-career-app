import express from 'express';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    getAutomationHistory,
    getAutomationRun,
    getAutomationStatus,
    triggerAutomationRun
} from './automation.js';
import { initDb } from './db.js';
import { importLegacyData } from './import-legacy.js';
import { ingestExternalJobSources } from './job-sources.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = dirname(SRC_DIR);
const PUBLIC_DIR = join(APP_ROOT, 'public');
const PORT = Number(process.env.PORT || 3580);

const app = express();
const db = initDb();

const insertCompany = db.prepare(`
  INSERT INTO companies (name, website, industry, notes)
  VALUES (@name, @website, @industry, @notes)
`);
const selectCompanyByName = db.prepare(
  'SELECT id FROM companies WHERE lower(name) = lower(?)'
);
const insertCaptureEvent = db.prepare(`
  INSERT INTO capture_events (event_type, form_key, source_url, payload_json, created_at)
  VALUES (@event_type, @form_key, @source_url, @payload_json, CURRENT_TIMESTAMP)
`);
const selectCaptureDraftByFormKey = db.prepare(`
  SELECT *
  FROM capture_drafts
  WHERE form_key = ?
  LIMIT 1
`);
const selectCaptureDraftBySourceUrl = db.prepare(`
  SELECT *
  FROM capture_drafts
  WHERE source_url = ?
  ORDER BY datetime(last_seen_at) DESC
  LIMIT 1
`);
const selectCaptureDrafts = db.prepare(`
  SELECT *
  FROM capture_drafts
  ORDER BY datetime(last_seen_at) DESC
  LIMIT ?
`);
const selectCaptureEvents = db.prepare(`
  SELECT *
  FROM capture_events
  ORDER BY datetime(created_at) DESC
  LIMIT ?
`);
const upsertCaptureDraft = db.prepare(`
  INSERT INTO capture_drafts (
    form_key, source_url, source_host, source_path, page_title, company_hint, role_hint,
    fields_json, page_context_json, last_seen_at, created_at, updated_at
  ) VALUES (
    @form_key, @source_url, @source_host, @source_path, @page_title, @company_hint, @role_hint,
    @fields_json, @page_context_json, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
  )
  ON CONFLICT(form_key) DO UPDATE SET
    source_url = excluded.source_url,
    source_host = excluded.source_host,
    source_path = excluded.source_path,
    page_title = excluded.page_title,
    company_hint = COALESCE(excluded.company_hint, capture_drafts.company_hint),
    role_hint = COALESCE(excluded.role_hint, capture_drafts.role_hint),
    fields_json = excluded.fields_json,
    page_context_json = excluded.page_context_json,
    last_seen_at = CURRENT_TIMESTAMP,
    updated_at = CURRENT_TIMESTAMP
`);
const selectResumeList = db.prepare(`
  SELECT
    id,
    title,
    full_name,
    target_role,
    location,
    email,
    phone,
    website,
    github_url,
    linkedin_url,
    summary,
    skills_json,
    experience_json,
    projects_json,
    education_json,
    github_context_json,
    created_at,
    updated_at
  FROM resumes
  ORDER BY datetime(updated_at) DESC, id DESC
`);
const selectResumeById = db.prepare(`
  SELECT
    id,
    title,
    full_name,
    target_role,
    location,
    email,
    phone,
    website,
    github_url,
    linkedin_url,
    summary,
    skills_json,
    experience_json,
    projects_json,
    education_json,
    github_context_json,
    created_at,
    updated_at
  FROM resumes
  WHERE id = ?
  LIMIT 1
`);
const insertResume = db.prepare(`
  INSERT INTO resumes (
    title,
    full_name,
    target_role,
    location,
    email,
    phone,
    website,
    github_url,
    linkedin_url,
    summary,
    skills_json,
    experience_json,
    projects_json,
    education_json,
    github_context_json,
    created_at,
    updated_at
  ) VALUES (
    @title,
    @full_name,
    @target_role,
    @location,
    @email,
    @phone,
    @website,
    @github_url,
    @linkedin_url,
    @summary,
    @skills_json,
    @experience_json,
    @projects_json,
    @education_json,
    @github_context_json,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  )
`);
const updateResumeById = db.prepare(`
  UPDATE resumes
  SET
    title = @title,
    full_name = @full_name,
    target_role = @target_role,
    location = @location,
    email = @email,
    phone = @phone,
    website = @website,
    github_url = @github_url,
    linkedin_url = @linkedin_url,
    summary = @summary,
    skills_json = @skills_json,
    experience_json = @experience_json,
    projects_json = @projects_json,
    education_json = @education_json,
    github_context_json = @github_context_json,
    updated_at = CURRENT_TIMESTAMP
  WHERE id = @id
`);
const deleteResumeById = db.prepare('DELETE FROM resumes WHERE id = ?');
const selectFounderSignals = db.prepare(`
  SELECT
    id,
    twitter_handle,
    display_name,
    company_name,
    follows_you,
    source,
    notes,
    created_at,
    updated_at
  FROM founder_company_signals
  ORDER BY datetime(updated_at) DESC, id DESC
`);
const selectFounderFollowedSignals = db.prepare(`
  SELECT
    id,
    twitter_handle,
    display_name,
    company_name,
    follows_you,
    source,
    notes,
    created_at,
    updated_at
  FROM founder_company_signals
  WHERE follows_you = 1
  ORDER BY datetime(updated_at) DESC, id DESC
`);
const upsertFounderSignal = db.prepare(`
  INSERT INTO founder_company_signals (
    twitter_handle,
    display_name,
    company_name,
    follows_you,
    source,
    notes,
    created_at,
    updated_at
  ) VALUES (
    @twitter_handle,
    @display_name,
    @company_name,
    @follows_you,
    @source,
    @notes,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  )
  ON CONFLICT(twitter_handle, company_name) DO UPDATE SET
    display_name = excluded.display_name,
    follows_you = excluded.follows_you,
    source = excluded.source,
    notes = excluded.notes,
    updated_at = CURRENT_TIMESTAMP
`);
const selectFounderSignalById = db.prepare(
  'SELECT * FROM founder_company_signals WHERE id = ? LIMIT 1'
);
const deleteFounderSignalById = db.prepare('DELETE FROM founder_company_signals WHERE id = ?');
const deleteFounderSignalByKey = db.prepare(
  'DELETE FROM founder_company_signals WHERE twitter_handle = ? AND company_name = ?'
);
const selectSocialSignals = db.prepare(`
  SELECT
    id,
    twitter_handle,
    display_name,
    company_name,
    role_type,
    role_title,
    follows_you,
    company_domain,
    confidence,
    source,
    evidence_url,
    notes,
    created_at,
    updated_at
  FROM social_company_signals
  ORDER BY datetime(updated_at) DESC, id DESC
  LIMIT ?
`);
const selectSocialFollowedSignals = db.prepare(`
  SELECT
    id,
    twitter_handle,
    display_name,
    company_name,
    role_type,
    role_title,
    follows_you,
    company_domain,
    confidence,
    source,
    evidence_url,
    notes,
    created_at,
    updated_at
  FROM social_company_signals
  WHERE follows_you = 1
  ORDER BY datetime(updated_at) DESC, id DESC
  LIMIT ?
`);
const selectSocialSignalByKey = db.prepare(`
  SELECT *
  FROM social_company_signals
  WHERE twitter_handle = ? AND company_name = ? AND role_type = ?
  LIMIT 1
`);
const upsertSocialSignal = db.prepare(`
  INSERT INTO social_company_signals (
    twitter_handle,
    display_name,
    company_name,
    role_type,
    role_title,
    follows_you,
    company_domain,
    confidence,
    source,
    evidence_url,
    notes,
    created_at,
    updated_at
  ) VALUES (
    @twitter_handle,
    @display_name,
    @company_name,
    @role_type,
    @role_title,
    @follows_you,
    @company_domain,
    @confidence,
    @source,
    @evidence_url,
    @notes,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  )
  ON CONFLICT(twitter_handle, company_name, role_type) DO UPDATE SET
    display_name = excluded.display_name,
    role_title = excluded.role_title,
    follows_you = excluded.follows_you,
    company_domain = excluded.company_domain,
    confidence = excluded.confidence,
    source = excluded.source,
    evidence_url = excluded.evidence_url,
    notes = excluded.notes,
    updated_at = CURRENT_TIMESTAMP
`);
const deleteSocialSignalById = db.prepare('DELETE FROM social_company_signals WHERE id = ?');
const selectSocialSignalById = db.prepare(
  'SELECT * FROM social_company_signals WHERE id = ? LIMIT 1'
);
const deleteSocialSignalByKey = db.prepare(`
  DELETE FROM social_company_signals
  WHERE twitter_handle = ? AND company_name = ? AND role_type = ?
`);

const VALID_APP_STATUSES = new Set([
  'lead',
  'researching',
  'applied',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
  'archived'
]);
const VALID_REMOTE_TYPES = new Set(['remote', 'hybrid', 'onsite', 'unknown']);
const VALID_CAPTURE_EVENT_TYPES = new Set([
  'draft_saved',
  'draft_loaded',
  'form_submitted',
  'application_created'
]);
const VALID_JOB_STATUSES = new Set([
  'new',
  'interested',
  'applied',
  'hidden',
  'expired',
  'archived'
]);
const VALID_SOCIAL_ROLE_TYPES = new Set([
  'founder',
  'team',
  'recruiter',
  'advisor',
  'investor',
  'unknown'
]);
const BLOCKED_COMPANY_NAMES = new Set([
  'unknown company',
  'about',
  'localhost'
]);
const BLOCKED_ROLE_NAMES = new Set([
  'untitled role',
  'conversation list',
  'are these results helpful?',
  'resume library',
  'licenses & certificationslicenses & certifications',
  'no title found no company found 0% match (poor)'
]);
const BLOCKED_TEXT_FRAGMENTS = [
  'conversation list',
  'are these results helpful',
  'licenses & certifications',
  'no title found no company found',
  'untitled role'
];
const JOB_TOKEN_STOPWORDS = new Set([
  'and',
  'or',
  'the',
  'a',
  'an',
  'to',
  'for',
  'of',
  'in',
  'on',
  'with',
  'at',
  'by',
  'from',
  'is',
  'are',
  'be',
  'as',
  'this',
  'that',
  'you',
  'your',
  'our',
  'we',
  'us',
  'it',
  'its',
  'ii',
  'iii',
  'iv',
  'sr',
  'jr',
  'staff',
  'senior',
  'lead',
  'full',
  'stack',
  'engineer',
  'developer'
]);

const DOC_SECTIONS = [
  {
    slug: 'platform-overview',
    title: 'Platform Overview',
    category: 'Core',
    summary: 'How Dashboard, Pipeline, Tinder, Capture, Profile, and Automation work together.',
    content:
      'Unified Career OS is one operating loop. Dashboard tracks priorities, Pipeline controls stage transitions, Tinder triages job flow, Capture converts form drafts, Profile manages resume variants, and Automation keeps sources synchronized.'
  },
  {
    slug: 'daily-operating-loop',
    title: 'Daily Operating Loop',
    category: 'Workflow',
    summary: 'Recommended cadence for reviewing jobs, updating pipeline, and running automation.',
    content:
      'Start with Dashboard actions. Move to Tinder for triage. Push high-signal jobs into Pipeline as leads. Convert captured drafts in Capture. Update resume variants in Profile, then run Quick or Full automation and verify upcoming events.'
  },
  {
    slug: 'resume-variants',
    title: 'Resume Variants Strategy',
    category: 'Profile',
    summary: 'How to maintain multiple resumes without losing consistency.',
    content:
      'Maintain one resume per target role cluster. Keep a stable core summary, then tune role-specific skills, projects, and impact bullets. Use GitHub context to include only relevant repos for each variant.'
  },
  {
    slug: 'github-context-for-resumes',
    title: 'GitHub Context For Resumes',
    category: 'Profile',
    summary: 'Using project signals and repositories to strengthen resume credibility.',
    content:
      'GitHub context is generated from project records and detected repository URLs. Pull top-scoring repos into role-aligned resumes and describe impact: shipped systems, performance gains, architecture decisions, and measurable outcomes.'
  },
  {
    slug: 'pipeline-stage-rules',
    title: 'Pipeline Stage Rules',
    category: 'Pipeline',
    summary: 'What each stage means and how to avoid stale leads.',
    content:
      'Lead and Researching should move fast with explicit next actions. Applied and Interview should always have event coverage. Offer, Rejected, Withdrawn, and Archived close the loop. Review stale leads older than fourteen days weekly.'
  },
  {
    slug: 'capture-userscript-flow',
    title: 'Capture Userscript Flow',
    category: 'Capture',
    summary: 'How form drafts are saved, restored, and converted into applications.',
    content:
      'Capture stores field payloads by form key and source URL. Drafts can be inspected before conversion. Converting draft to application preserves captured fields in notes for auditability and follow-up.'
  },
  {
    slug: 'automation-profiles',
    title: 'Automation Profiles',
    category: 'Automation',
    summary: 'When to run Quick vs Full and how to interpret run status.',
    content:
      'Quick is for fast sync and operational continuity. Full runs complete end-to-end ingestion and analysis. Completed means pipeline safe, failed means inspect run history and retry after resolving source-level issues.'
  },
  {
    slug: 'job-post-intelligence',
    title: 'Job Post Intelligence',
    category: 'Automation',
    summary: 'How social team signals and preference scoring rank openings.',
    content:
      'Each job post is ranked with base relevance, preference alignment from your decision history, and social-company evidence. Founder, recruiter, and team signals are weighted differently. Follower-linked matches receive higher priority.'
  },
  {
    slug: 'social-signals-api',
    title: 'Social Signals API',
    category: 'API',
    summary: 'Endpoints for importing and managing X/company relationship signals.',
    content:
      'Use /api/social-signals and /api/social-signals/import to store handle-to-company links with role type, confidence, and follows-you state. Use /api/jobs/intelligence to retrieve ranked jobs with explanation and social evidence.'
  },
  {
    slug: 'events-and-follow-ups',
    title: 'Events And Follow-Ups',
    category: 'Execution',
    summary: 'Scheduling discipline for interviews, deadlines, and networking actions.',
    content:
      'Every active application should map to at least one next event. Keep pending events visible and prioritize items happening in zero to two days. Completed and cancelled statuses preserve timeline accuracy.'
  },
  {
    slug: 'api-quick-reference',
    title: 'API Quick Reference',
    category: 'API',
    summary: 'Key endpoints for applications, automation, capture, profile, and docs.',
    content:
      'Core endpoints include /api/summary, /api/applications, /api/jobs, /api/projects, /api/events, /api/capture/*, /api/automation/*, /api/resumes, /api/profile/context, and /api/docs.'
  },
  {
    slug: 'ux-principles',
    title: 'UX Principles',
    category: 'Design',
    summary: 'Rules used to keep the platform fast, clear, and decision-focused.',
    content:
      'Favor visible state, direct actions, minimal steps, and high signal density. Keep edits local to context, maintain predictable page structure, and make critical actions obvious without visual noise.'
  }
];

function ensureCompany(name) {
  const normalizedName = String(name || '').trim();
  if (!normalizedName) return null;

  let row = selectCompanyByName.get(normalizedName);
  if (!row) {
    insertCompany.run({
      name: normalizedName,
      website: null,
      industry: null,
      notes: null
    });
    row = selectCompanyByName.get(normalizedName);
  }
  return row ? row.id : null;
}

function parseJson(value, fallback = null) {
  if (value == null) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function toCount(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function buildTrend(currentCount, previousCount, windowLabel) {
  const current = toCount(currentCount);
  const previous = toCount(previousCount);
  const delta = current - previous;
  let percent = 0;
  if (previous === 0) {
    percent = current > 0 ? 100 : 0;
  } else {
    percent = Math.round((delta / previous) * 100);
  }

  return {
    current,
    previous,
    delta,
    percent,
    direction: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat',
    windowLabel
  };
}

function clipText(value, max = 30000) {
  const text = String(value ?? '');
  return text.length <= max ? text : text.slice(0, max);
}

function parseArrayInput(value, fallback = []) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    const parsed = parseJson(value, fallback);
    return Array.isArray(parsed) ? parsed : fallback;
  }
  return fallback;
}

function clipOptional(value, max = 1000) {
  const text = String(value ?? '').trim();
  if (!text) return null;
  return clipText(text, max);
}

function sanitizeStringArray(value, options = {}) {
  const { maxItems = 40, maxLength = 120 } = options;
  const source = parseArrayInput(value, []);
  const result = [];
  const seen = new Set();
  for (const item of source) {
    const text = clipOptional(item, maxLength);
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(text);
    if (result.length >= maxItems) break;
  }
  return result;
}

function sanitizeExperienceArray(value) {
  const source = parseArrayInput(value, []);
  const rows = [];
  for (const item of source) {
    const row = item && typeof item === 'object' ? item : {};
    const cleaned = {
      company: clipOptional(row.company, 180),
      role: clipOptional(row.role, 180),
      startDate: clipOptional(row.startDate, 60),
      endDate: clipOptional(row.endDate, 60),
      location: clipOptional(row.location, 120),
      highlights: sanitizeStringArray(row.highlights, { maxItems: 10, maxLength: 320 })
    };
    if (!cleaned.company && !cleaned.role) continue;
    rows.push(cleaned);
    if (rows.length >= 24) break;
  }
  return rows;
}

function sanitizeProjectArray(value) {
  const source = parseArrayInput(value, []);
  const rows = [];
  for (const item of source) {
    const row = item && typeof item === 'object' ? item : {};
    const cleaned = {
      name: clipOptional(row.name, 180),
      url: clipOptional(row.url, 500),
      description: clipOptional(row.description, 600),
      highlights: sanitizeStringArray(row.highlights, { maxItems: 10, maxLength: 320 })
    };
    if (!cleaned.name) continue;
    rows.push(cleaned);
    if (rows.length >= 24) break;
  }
  return rows;
}

function sanitizeEducationArray(value) {
  const source = parseArrayInput(value, []);
  const rows = [];
  for (const item of source) {
    const row = item && typeof item === 'object' ? item : {};
    const cleaned = {
      institution: clipOptional(row.institution, 220),
      degree: clipOptional(row.degree, 220),
      startDate: clipOptional(row.startDate, 60),
      endDate: clipOptional(row.endDate, 60),
      details: sanitizeStringArray(row.details, { maxItems: 8, maxLength: 320 })
    };
    if (!cleaned.institution && !cleaned.degree) continue;
    rows.push(cleaned);
    if (rows.length >= 16) break;
  }
  return rows;
}

function sanitizeGithubContextArray(value) {
  const source = parseArrayInput(value, []);
  const rows = [];
  for (const item of source) {
    const row = item && typeof item === 'object' ? item : {};
    const score = Number(row.score);
    const cleaned = {
      name: clipOptional(row.name, 220),
      url: clipOptional(row.url, 500),
      description: clipOptional(row.description, 700),
      score: Number.isFinite(score) ? score : null,
      tier: clipOptional(row.tier, 40),
      lastCommitAt: clipOptional(row.lastCommitAt, 60)
    };
    if (!cleaned.name && !cleaned.url) continue;
    rows.push(cleaned);
    if (rows.length >= 40) break;
  }
  return rows;
}

function extractGithubUrl(value) {
  if (!value) return null;
  const text = String(value);
  const match = text.match(
    /https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\/)?/i
  );
  if (!match) return null;
  return match[0].replace(/\/$/, '').replace(/\.git$/i, '');
}

function toObject(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value;
  }
  return {};
}

function normalizeLooseText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeCompanyKey(value) {
  return normalizeLooseText(value).replace(/[^a-z0-9 ]+/g, '').trim();
}

function normalizeTwitterHandle(value) {
  return String(value || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9_]/g, '')
    .toLowerCase();
}

function toBoolean(value, fallback = false) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (!normalized) return fallback;
    if (['1', 'true', 'yes', 'y', 'on'].includes(normalized)) return true;
    if (['0', 'false', 'no', 'n', 'off'].includes(normalized)) return false;
  }
  return fallback;
}

function normalizeFounderSignalPayload(body = {}) {
  const twitterHandle = normalizeTwitterHandle(body.twitterHandle ?? body.twitter_handle);
  const companyName = clipOptional(body.companyName ?? body.company_name, 240);
  const displayName = clipOptional(body.displayName ?? body.display_name, 240);
  const followsYou = toBoolean(body.followsYou ?? body.follows_you, true) ? 1 : 0;
  const source = clipOptional(body.source, 80) || 'manual';
  const notes = clipOptional(body.notes, 600);
  return {
    twitter_handle: twitterHandle,
    company_name: companyName,
    display_name: displayName,
    follows_you: followsYou,
    source,
    notes
  };
}

function normalizeDomain(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (!raw) return null;
  const candidate = raw.includes('://') ? raw : `https://${raw}`;
  try {
    const url = new URL(candidate);
    return String(url.hostname || '')
      .toLowerCase()
      .replace(/^www\./, '')
      .replace(/[^a-z0-9.-]/g, '')
      .trim();
  } catch {
    const fallback = raw
      .replace(/^www\./, '')
      .replace(/[^a-z0-9.-]/g, '')
      .trim();
    return fallback || null;
  }
}

function normalizeSocialRoleType(value, fallback = 'team') {
  const normalized = String(value || fallback)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
  if (VALID_SOCIAL_ROLE_TYPES.has(normalized)) return normalized;
  if (['team_member', 'employee', 'staff', 'engineer'].includes(normalized)) return 'team';
  if (['hiring_manager', 'talent', 'recruiting'].includes(normalized)) return 'recruiter';
  if (['founding', 'cofounder', 'co-founder'].includes(normalized)) return 'founder';
  return fallback;
}

function normalizeConfidence(value, fallback = 0.72) {
  const score = Number(value);
  if (!Number.isFinite(score)) return fallback;
  if (score < 0) return 0;
  if (score > 1) return 1;
  return score;
}

function normalizeSocialSignalPayload(body = {}) {
  const roleType = normalizeSocialRoleType(
    body.roleType ?? body.role_type ?? body.relationshipType ?? body.relationship_type,
    'team'
  );
  const twitterHandle = normalizeTwitterHandle(body.twitterHandle ?? body.twitter_handle);
  const companyName = clipOptional(body.companyName ?? body.company_name, 240);
  const displayName = clipOptional(body.displayName ?? body.display_name, 240);
  const roleTitle = clipOptional(body.roleTitle ?? body.role_title, 220);
  const followsYou = toBoolean(body.followsYou ?? body.follows_you, false) ? 1 : 0;
  const companyDomain = normalizeDomain(
    body.companyDomain ?? body.company_domain ?? body.domain ?? body.website
  );
  const defaultConfidence =
    roleType === 'founder'
      ? 0.92
      : roleType === 'recruiter'
        ? 0.78
        : roleType === 'advisor' || roleType === 'investor'
          ? 0.65
          : 0.72;
  const confidence = normalizeConfidence(body.confidence, defaultConfidence);
  const source = clipOptional(body.source, 80) || 'manual';
  const evidenceUrl = clipOptional(body.evidenceUrl ?? body.evidence_url, 900);
  const notes = clipOptional(body.notes, 600);
  return {
    twitter_handle: twitterHandle,
    company_name: companyName,
    display_name: displayName,
    role_type: roleType,
    role_title: roleTitle,
    follows_you: followsYou,
    company_domain: companyDomain,
    confidence,
    source,
    evidence_url: evidenceUrl,
    notes
  };
}

function transformFounderSignalRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    twitterHandle: row.twitter_handle,
    displayName: row.display_name,
    companyName: row.company_name,
    followsYou: Boolean(row.follows_you),
    source: row.source,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function transformSocialSignalRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    twitterHandle: row.twitter_handle,
    displayName: row.display_name,
    companyName: row.company_name,
    roleType: normalizeSocialRoleType(row.role_type, 'team'),
    roleTitle: row.role_title,
    followsYou: Boolean(row.follows_you),
    companyDomain: row.company_domain,
    confidence: normalizeConfidence(row.confidence, 0.72),
    source: row.source,
    evidenceUrl: row.evidence_url,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function toSocialFounderPayload(row = {}) {
  return {
    twitter_handle: normalizeTwitterHandle(row.twitter_handle),
    company_name: clipOptional(row.company_name, 240),
    display_name: clipOptional(row.display_name, 240),
    role_type: 'founder',
    role_title: null,
    follows_you: row.follows_you ? 1 : 0,
    company_domain: null,
    confidence: 0.92,
    source: clipOptional(row.source, 80) || 'legacy-founder',
    evidence_url: null,
    notes: clipOptional(row.notes, 600)
  };
}

function loadUnifiedSocialSignals({ followsYouOnly = false, limit = 1600 } = {}) {
  const safeLimit = Number.isFinite(limit) ? Math.max(20, Math.min(limit, 5000)) : 1600;
  const socialRows = followsYouOnly
    ? selectSocialFollowedSignals.all(safeLimit)
    : selectSocialSignals.all(safeLimit);
  const legacyFounderRows = followsYouOnly
    ? selectFounderFollowedSignals.all()
    : selectFounderSignals.all();

  const deduped = new Map();
  for (const row of socialRows) {
    const roleType = normalizeSocialRoleType(row.role_type, 'team');
    const key = `${normalizeTwitterHandle(row.twitter_handle)}|${normalizeCompanyKey(row.company_name)}|${roleType}`;
    deduped.set(key, { ...row, role_type: roleType });
  }
  for (const founderRow of legacyFounderRows) {
    const mapped = toSocialFounderPayload(founderRow);
    if (!mapped.twitter_handle || !mapped.company_name) continue;
    const key = `${mapped.twitter_handle}|${normalizeCompanyKey(mapped.company_name)}|founder`;
    if (deduped.has(key)) continue;
    deduped.set(key, {
      id: founderRow.id,
      ...mapped,
      created_at: founderRow.created_at,
      updated_at: founderRow.updated_at
    });
  }

  return [...deduped.values()];
}

function syncFounderSignalsIntoSocial() {
  const founderRows = selectFounderSignals.all();
  if (!founderRows.length) return;
  const syncMany = db.transaction((rows) => {
    for (const row of rows) {
      const payload = toSocialFounderPayload(row);
      if (!payload.twitter_handle || !payload.company_name) continue;
      upsertSocialSignal.run(payload);
    }
  });
  syncMany(founderRows);
}

function buildSocialSignalLookup(rows) {
  const companyLookup = new Map();
  const domainLookup = new Map();
  for (const row of rows) {
    const roleType = normalizeSocialRoleType(row.role_type, 'team');
    const normalized = {
      id: row.id ?? null,
      twitter_handle: normalizeTwitterHandle(row.twitter_handle),
      display_name: row.display_name || null,
      company_name: row.company_name || null,
      role_type: roleType,
      role_title: row.role_title || null,
      follows_you: row.follows_you ? 1 : 0,
      company_domain: normalizeDomain(row.company_domain),
      confidence: normalizeConfidence(row.confidence, roleType === 'founder' ? 0.92 : 0.72),
      source: row.source || 'manual',
      evidence_url: row.evidence_url || null,
      notes: row.notes || null
    };
    if (!normalized.twitter_handle || !normalized.company_name) continue;

    const companyKey = normalizeCompanyKey(normalized.company_name);
    if (companyKey) {
      if (!companyLookup.has(companyKey)) companyLookup.set(companyKey, []);
      companyLookup.get(companyKey).push(normalized);
    }

    if (normalized.company_domain) {
      if (!domainLookup.has(normalized.company_domain)) domainLookup.set(normalized.company_domain, []);
      domainLookup.get(normalized.company_domain).push(normalized);
    }
  }
  return { companyLookup, domainLookup };
}

function parseHost(value) {
  const text = String(value || '').trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    return normalizeDomain(url.hostname);
  } catch {
    return normalizeDomain(text);
  }
}

function getSocialRoleWeight(roleType) {
  const normalized = normalizeSocialRoleType(roleType, 'team');
  if (normalized === 'founder') return 22;
  if (normalized === 'recruiter') return 15;
  if (normalized === 'team') return 12;
  if (normalized === 'advisor') return 8;
  if (normalized === 'investor') return 6;
  return 5;
}

function findSocialMatchesForJob(job, lookup) {
  if (!lookup?.companyLookup?.size && !lookup?.domainLookup?.size) return [];
  const companyKey = normalizeCompanyKey(job.company_name);
  const urlHost = parseHost(job.url);

  const candidates = [];
  if (companyKey && lookup.companyLookup.has(companyKey)) {
    candidates.push(...lookup.companyLookup.get(companyKey));
  } else if (companyKey) {
    for (const [key, rows] of lookup.companyLookup.entries()) {
      if (key.length < 4 || companyKey.length < 4) continue;
      if (companyKey.includes(key) || key.includes(companyKey)) {
        candidates.push(...rows);
      }
    }
  }

  if (urlHost && lookup.domainLookup.has(urlHost)) {
    candidates.push(...lookup.domainLookup.get(urlHost));
  }

  const deduped = new Map();
  for (const row of candidates) {
    const key = `${row.twitter_handle}|${normalizeCompanyKey(row.company_name)}|${normalizeSocialRoleType(row.role_type, 'team')}`;
    if (!deduped.has(key)) deduped.set(key, row);
  }

  return [...deduped.values()]
    .sort((a, b) => {
      const followerDelta = Number(b.follows_you || 0) - Number(a.follows_you || 0);
      if (followerDelta !== 0) return followerDelta;
      const roleDelta = getSocialRoleWeight(b.role_type) - getSocialRoleWeight(a.role_type);
      if (roleDelta !== 0) return roleDelta;
      return Number(b.confidence || 0) - Number(a.confidence || 0);
    })
    .slice(0, 8);
}

function summarizeSocialMatches(matches) {
  const summary = {
    totalSignals: matches.length,
    followerSignals: 0,
    founderSignals: 0,
    recruiterSignals: 0,
    teamSignals: 0
  };
  for (const row of matches) {
    if (row.follows_you) summary.followerSignals += 1;
    const roleType = normalizeSocialRoleType(row.role_type, 'team');
    if (roleType === 'founder') summary.founderSignals += 1;
    else if (roleType === 'recruiter') summary.recruiterSignals += 1;
    else if (roleType === 'team') summary.teamSignals += 1;
  }
  return summary;
}

function scoreSocialMatches(matches, summary) {
  if (!matches.length) return 0;
  let score = 0;
  for (const row of matches) {
    const roleWeight = getSocialRoleWeight(row.role_type);
    const confidence = normalizeConfidence(row.confidence, 0.72);
    const followMultiplier = row.follows_you ? 1.35 : 0.45;
    score += roleWeight * followMultiplier * (0.55 + confidence);
  }
  if (summary.followerSignals >= 2) score += 6;
  if (summary.founderSignals >= 1 && summary.followerSignals >= 1) score += 10;
  return Math.round(Math.min(85, score) * 1000) / 1000;
}

function computeJobFreshnessBoost(collectedAt) {
  if (!collectedAt) return 0;
  const timestamp = Date.parse(collectedAt);
  if (!Number.isFinite(timestamp)) return 0;
  const ageHours = (Date.now() - timestamp) / (1000 * 60 * 60);
  if (ageHours <= 24) return 4;
  if (ageHours <= 72) return 2;
  if (ageHours <= 24 * 7) return 0.75;
  return 0;
}

function roundMetric(value, precision = 3) {
  const safe = Number(value);
  if (!Number.isFinite(safe)) return 0;
  const factor = 10 ** precision;
  return Math.round(safe * factor) / factor;
}

function toSignalEvidence(rows) {
  return rows.map((row) => ({
    id: row.id ?? null,
    twitterHandle: row.twitter_handle,
    displayName: row.display_name || null,
    companyName: row.company_name,
    roleType: normalizeSocialRoleType(row.role_type, 'team'),
    roleTitle: row.role_title || null,
    followsYou: Boolean(row.follows_you),
    confidence: normalizeConfidence(row.confidence, 0.72),
    source: row.source || null,
    evidenceUrl: row.evidence_url || null
  }));
}

function buildJobRecommendationReasons({ matchScore, preferenceScore, socialScore, summary }) {
  const reasons = [];
  if (summary.followerSignals > 0) {
    reasons.push(`${summary.followerSignals} matched team signal(s) follow you on X.`);
  }
  if (summary.founderSignals > 0) {
    reasons.push(`${summary.founderSignals} founder signal(s) detected for this company.`);
  }
  if (preferenceScore >= 8) {
    reasons.push('Role tokens align with jobs you previously liked.');
  } else if (preferenceScore <= -6) {
    reasons.push('Role tokens conflict with jobs you previously hid.');
  }
  if (matchScore >= 70) {
    reasons.push('Base job relevance score is high.');
  }
  if (socialScore <= 0 && reasons.length === 0) {
    reasons.push('Included by role relevance and source recency.');
  }
  return reasons.slice(0, 3);
}

function annotateJobsWithIntelligence(rows, options = {}) {
  const personalize = options.personalize !== false;
  const profile = personalize ? buildJobPreferenceProfile() : null;
  const socialLookup = buildSocialSignalLookup(loadUnifiedSocialSignals({ followsYouOnly: false }));

  return rows
    .map((row) => {
      const baseMatchScore = Number(row.match_score || 0);
      const preference = personalize
        ? scoreJobForUserPreferences(row, profile)
        : { rankingScore: baseMatchScore, preferenceScore: 0 };
      const preferenceScore = Number(preference.preferenceScore || 0);
      const preferenceBoost = Math.max(-20, Math.min(42, preferenceScore * 0.58));
      const socialMatches = findSocialMatchesForJob(row, socialLookup);
      const summary = summarizeSocialMatches(socialMatches);
      const socialScore = scoreSocialMatches(socialMatches, summary);
      const freshnessBoost = computeJobFreshnessBoost(row.collected_at);
      const intelligenceScore = baseMatchScore * 0.62 + preferenceBoost + socialScore + freshnessBoost;
      const reasons = buildJobRecommendationReasons({
        matchScore: baseMatchScore,
        preferenceScore,
        socialScore,
        summary
      });
      const founderMatches = toSignalEvidence(
        socialMatches.filter(
          (match) =>
            normalizeSocialRoleType(match.role_type, 'team') === 'founder' && Number(match.follows_you) === 1
        )
      );

      return {
        ...row,
        ranking_score: roundMetric(preference.rankingScore),
        preference_score: roundMetric(preferenceScore),
        social_score: roundMetric(socialScore),
        intelligence_score: roundMetric(intelligenceScore),
        signal_count: summary.totalSignals,
        follower_signal_count: summary.followerSignals,
        founder_signal_count: summary.founderSignals,
        recruiter_signal_count: summary.recruiterSignals,
        team_signal_count: summary.teamSignals,
        social_matches: toSignalEvidence(socialMatches),
        founder_matches: founderMatches,
        recommendation_reasons: reasons,
        recommendation_reason: reasons[0] || null
      };
    })
    .sort((a, b) => {
      const byIntelligence = Number(b.intelligence_score || 0) - Number(a.intelligence_score || 0);
      if (byIntelligence !== 0) return byIntelligence;
      const byRanking = Number(b.ranking_score || 0) - Number(a.ranking_score || 0);
      if (byRanking !== 0) return byRanking;
      const byMatch = Number(b.match_score || 0) - Number(a.match_score || 0);
      if (byMatch !== 0) return byMatch;
      return String(b.collected_at || '').localeCompare(String(a.collected_at || ''));
    });
}

function isBlockedCompanyName(value) {
  const company = normalizeLooseText(value);
  if (!company) return true;
  if (BLOCKED_COMPANY_NAMES.has(company)) return true;
  if (company.startsWith('unknown company')) return true;
  return false;
}

function isBlockedRoleName(value) {
  const role = normalizeLooseText(value);
  if (!role) return true;
  if (BLOCKED_ROLE_NAMES.has(role)) return true;
  return BLOCKED_TEXT_FRAGMENTS.some((fragment) => role.includes(fragment));
}

function isBlockedApplicationUrl(value) {
  const text = String(value || '').trim();
  if (!text) return false;
  if (/^about:/i.test(text)) return true;
  try {
    const url = new URL(text);
    const host = normalizeLooseText(url.host);
    return host === 'localhost' || host === '127.0.0.1';
  } catch {
    return false;
  }
}

function validateApplicationContent(companyName, role, url = null) {
  if (isBlockedCompanyName(companyName)) {
    return { ok: false, error: 'company looks like placeholder text' };
  }
  if (isBlockedRoleName(role)) {
    return { ok: false, error: 'role looks like placeholder text' };
  }
  if (isBlockedApplicationUrl(url)) {
    return { ok: false, error: 'url points to a local/non-job page' };
  }
  return { ok: true, error: null };
}

function normalizeStatus(value, fallback = 'researching') {
  const status = String(value || fallback).trim().toLowerCase();
  return VALID_APP_STATUSES.has(status) ? status : fallback;
}

function normalizeRemoteType(value, fallback = 'unknown') {
  const remoteType = String(value || fallback).trim().toLowerCase();
  return VALID_REMOTE_TYPES.has(remoteType) ? remoteType : fallback;
}

function normalizeCaptureEventType(value, fallback = 'draft_saved') {
  const eventType = String(value || fallback).trim().toLowerCase();
  return VALID_CAPTURE_EVENT_TYPES.has(eventType) ? eventType : fallback;
}

function normalizeJobStatus(value, fallback = 'new') {
  const status = String(value || fallback).trim().toLowerCase();
  return VALID_JOB_STATUSES.has(status) ? status : fallback;
}

function tokenizeJobText(...parts) {
  const text = parts
    .map((part) => String(part || '').toLowerCase())
    .join(' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (!text) return [];
  return text
    .split(/\s+/g)
    .filter((token) => token.length >= 2 && !JOB_TOKEN_STOPWORDS.has(token));
}

function addWeightedTokens(target, tokens, weight = 1) {
  const unique = new Set(tokens);
  for (const token of unique) {
    target.set(token, (target.get(token) || 0) + weight);
  }
}

function buildJobPreferenceProfile() {
  const likedRows = db
    .prepare(`
      SELECT title, company_name, location, remote_type, source
      FROM jobs
      WHERE status IN ('interested', 'applied')
      ORDER BY datetime(collected_at) DESC
      LIMIT 300
    `)
    .all();

  const dislikedRows = db
    .prepare(`
      SELECT title, company_name, location, remote_type, source
      FROM jobs
      WHERE status IN ('hidden', 'expired')
      ORDER BY datetime(collected_at) DESC
      LIMIT 300
    `)
    .all();

  const activeRoleRows = db
    .prepare(`
      SELECT role, location, remote_type
      FROM applications
      WHERE status IN ('lead', 'researching', 'applied', 'interview', 'offer')
      ORDER BY datetime(updated_at) DESC
      LIMIT 240
    `)
    .all();

  const likedTokenWeights = new Map();
  const dislikedTokenWeights = new Map();
  const remoteAffinity = new Map();
  const sourceAffinity = new Map();

  for (const row of likedRows) {
    addWeightedTokens(
      likedTokenWeights,
      tokenizeJobText(row.title, row.company_name, row.location, row.remote_type, row.source),
      1.2
    );
    const remoteType = normalizeRemoteType(row.remote_type, 'unknown');
    remoteAffinity.set(remoteType, (remoteAffinity.get(remoteType) || 0) + 1);
    const source = String(row.source || '').trim().toLowerCase();
    if (source) {
      sourceAffinity.set(source, (sourceAffinity.get(source) || 0) + 0.5);
    }
  }

  for (const row of activeRoleRows) {
    addWeightedTokens(
      likedTokenWeights,
      tokenizeJobText(row.role, row.location, row.remote_type),
      0.45
    );
  }

  for (const row of dislikedRows) {
    addWeightedTokens(
      dislikedTokenWeights,
      tokenizeJobText(row.title, row.company_name, row.location, row.remote_type, row.source),
      1
    );
    const remoteType = normalizeRemoteType(row.remote_type, 'unknown');
    remoteAffinity.set(remoteType, (remoteAffinity.get(remoteType) || 0) - 0.6);
    const source = String(row.source || '').trim().toLowerCase();
    if (source) {
      sourceAffinity.set(source, (sourceAffinity.get(source) || 0) - 0.25);
    }
  }

  return {
    likedTokenWeights,
    dislikedTokenWeights,
    remoteAffinity,
    sourceAffinity,
    hasSignal: likedRows.length > 0 || dislikedRows.length > 0 || activeRoleRows.length > 0
  };
}

function scoreJobForUserPreferences(job, profile) {
  const baseScore = Number(job.match_score || 0);
  if (!profile?.hasSignal) {
    return { rankingScore: baseScore, preferenceScore: 0 };
  }

  const tokens = new Set(
    tokenizeJobText(job.title, job.company_name, job.location, job.remote_type, job.source)
  );
  let positive = 0;
  let negative = 0;
  for (const token of tokens) {
    positive += profile.likedTokenWeights.get(token) || 0;
    negative += profile.dislikedTokenWeights.get(token) || 0;
  }

  const tokenScore = positive - negative * 0.9;
  const remoteType = normalizeRemoteType(job.remote_type, 'unknown');
  const remoteScore = (profile.remoteAffinity.get(remoteType) || 0) * 1.25;
  const source = String(job.source || '').trim().toLowerCase();
  const sourceScore = (profile.sourceAffinity.get(source) || 0) * 0.6;
  const preferenceScore = tokenScore * 3 + remoteScore + sourceScore;

  const status = normalizeJobStatus(job.status, 'new');
  const rankingScore = status === 'new' ? baseScore + preferenceScore : baseScore;
  return { rankingScore, preferenceScore };
}

function createManualApplication({
  companyId,
  role,
  status,
  location,
  remoteType,
  url,
  salaryMin,
  salaryMax,
  appliedAt,
  notes,
  sourceRecordId = null
}) {
  const result = db.prepare(`
    INSERT INTO applications (
      source, source_record_id, company_id, role, status, location, remote_type, url,
      salary_min, salary_max, applied_at, notes, created_at, updated_at
    ) VALUES (
      'manual', @source_record_id, @company_id, @role, @status, @location, @remote_type, @url,
      @salary_min, @salary_max, @applied_at, @notes, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
    )
  `).run({
    source_record_id: sourceRecordId,
    company_id: companyId,
    role,
    status,
    location: location || null,
    remote_type: remoteType,
    url: url || null,
    salary_min: salaryMin || null,
    salary_max: salaryMax || null,
    applied_at: appliedAt || null,
    notes: notes || null
  });

  return Number(result.lastInsertRowid);
}

function parseUrlParts(inputUrl) {
  try {
    const url = new URL(String(inputUrl || '').trim());
    return { host: url.host, path: url.pathname };
  } catch {
    return { host: null, path: null };
  }
}

function transformCaptureDraft(row) {
  if (!row) return null;
  const fields = parseJson(row.fields_json, {}) || {};
  const pageContext = parseJson(row.page_context_json, {}) || {};
  return {
    id: row.id,
    formKey: row.form_key,
    sourceUrl: row.source_url,
    sourceHost: row.source_host,
    sourcePath: row.source_path,
    pageTitle: row.page_title,
    companyHint: row.company_hint,
    roleHint: row.role_hint,
    fields,
    pageContext,
    fieldCount: Object.keys(fields).length,
    lastSeenAt: row.last_seen_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function sanitizeResumePayload(body = {}) {
  const title = clipOptional(body.title, 180) || 'Untitled Resume';
  const fullName = clipOptional(body.fullName ?? body.full_name, 180);
  const targetRole = clipOptional(body.targetRole ?? body.target_role, 180);
  const location = clipOptional(body.location, 180);
  const email = clipOptional(body.email, 180);
  const phone = clipOptional(body.phone, 100);
  const website = clipOptional(body.website, 300);
  const githubUrl = clipOptional(body.githubUrl ?? body.github_url, 300);
  const linkedinUrl = clipOptional(body.linkedinUrl ?? body.linkedin_url, 300);
  const summary = clipOptional(body.summary, 4000);
  const skills = sanitizeStringArray(body.skills, { maxItems: 120, maxLength: 120 });
  const experience = sanitizeExperienceArray(body.experience);
  const projects = sanitizeProjectArray(body.projects);
  const education = sanitizeEducationArray(body.education);
  const githubContext = sanitizeGithubContextArray(
    body.githubContext ?? body.github_context
  );

  return {
    title,
    full_name: fullName,
    target_role: targetRole,
    location,
    email,
    phone,
    website,
    github_url: githubUrl,
    linkedin_url: linkedinUrl,
    summary,
    skills_json: JSON.stringify(skills),
    experience_json: JSON.stringify(experience),
    projects_json: JSON.stringify(projects),
    education_json: JSON.stringify(education),
    github_context_json: JSON.stringify(githubContext)
  };
}

function transformResumeRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    fullName: row.full_name,
    targetRole: row.target_role,
    location: row.location,
    email: row.email,
    phone: row.phone,
    website: row.website,
    githubUrl: row.github_url,
    linkedinUrl: row.linkedin_url,
    summary: row.summary,
    skills: parseJson(row.skills_json, []) || [],
    experience: parseJson(row.experience_json, []) || [],
    projects: parseJson(row.projects_json, []) || [],
    education: parseJson(row.education_json, []) || [],
    githubContext: parseJson(row.github_context_json, []) || [],
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function buildProfileContext() {
  const topSkills = db
    .prepare(`
      SELECT name, category, proficiency, last_seen_at
      FROM skills
      ORDER BY datetime(last_seen_at) DESC
      LIMIT 60
    `)
    .all()
    .map((row) => ({
      name: row.name,
      category: row.category || null,
      proficiency: row.proficiency || null,
      lastSeenAt: row.last_seen_at
    }));

  const topProjectsRaw = db
    .prepare(`
      SELECT
        name,
        path,
        score,
        tier,
        last_commit_at,
        analysis_notes,
        created_at,
        updated_at
      FROM projects
      ORDER BY COALESCE(score, 0) DESC, datetime(COALESCE(last_commit_at, updated_at, created_at)) DESC
      LIMIT 60
    `)
    .all();

  const topProjects = topProjectsRaw.map((row) => ({
    name: row.name,
    path: row.path || null,
    score: row.score != null ? Number(row.score) : null,
    tier: row.tier || null,
    lastCommitAt: row.last_commit_at || null,
    analysisNotes: row.analysis_notes || null,
    githubUrl: extractGithubUrl(row.path) || extractGithubUrl(row.analysis_notes)
  }));

  const roleSignals = db
    .prepare(`
      SELECT role, COUNT(*) AS count
      FROM applications
      GROUP BY role
      ORDER BY count DESC, role ASC
      LIMIT 16
    `)
    .all()
    .map((row) => ({ role: row.role, count: Number(row.count || 0) }));

  const companySignals = db
    .prepare(`
      SELECT c.name AS company_name, COUNT(*) AS count
      FROM applications a
      JOIN companies c ON c.id = a.company_id
      GROUP BY c.name
      ORDER BY count DESC, c.name ASC
      LIMIT 16
    `)
    .all()
    .map((row) => ({ companyName: row.company_name, count: Number(row.count || 0) }));

  const githubRepoMap = new Map();
  for (const project of topProjects) {
    if (!project.githubUrl) continue;
    const key = project.githubUrl.toLowerCase();
    if (githubRepoMap.has(key)) continue;
    githubRepoMap.set(key, {
      name: project.name,
      url: project.githubUrl,
      score: project.score,
      tier: project.tier,
      lastCommitAt: project.lastCommitAt,
      description: project.analysisNotes
    });
    if (githubRepoMap.size >= 40) break;
  }

  return {
    topSkills,
    topProjects,
    githubRepos: [...githubRepoMap.values()],
    roleSignals,
    companySignals,
    generatedAt: new Date().toISOString()
  };
}

function searchDocsSections(query, category) {
  const normalizedQuery = String(query || '').trim().toLowerCase();
  const normalizedCategory = String(category || '').trim().toLowerCase();

  let sections = DOC_SECTIONS;
  if (normalizedCategory && normalizedCategory !== 'all') {
    sections = sections.filter(
      (section) => String(section.category || '').toLowerCase() === normalizedCategory
    );
  }

  if (normalizedQuery) {
    sections = sections.filter((section) => {
      const haystack = [section.title, section.summary, section.content, section.category]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }

  return sections.map((section) => ({ ...section }));
}

syncFounderSignalsIntoSocial();

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.use(express.json({ limit: '1mb' }));
app.use(express.static(PUBLIC_DIR));

function parseIsoDateOnly(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  // Expect YYYY-MM-DD (date-only). Keep it date-only so SQLite datetime() can parse it.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  return raw;
}

function getDateRangeFromQuery(req) {
  const start = parseIsoDateOnly(req.query.start);
  const end = parseIsoDateOnly(req.query.end);
  if (!start || !end) return null;
  // Validate order (lexicographic works for YYYY-MM-DD).
  if (start > end) return { error: 'start must be <= end' };
  // Use an exclusive end bound (end + 1 day) so callers can treat end as inclusive.
  return { start, end, endExclusiveSql: `datetime(?, '+1 day')` };
}

function daysBetweenDateOnlyInclusive(start, end) {
  try {
    const s = new Date(`${start}T00:00:00`);
    const e = new Date(`${end}T00:00:00`);
    const ms = e.getTime() - s.getTime();
    const days = Math.floor(ms / (24 * 60 * 60 * 1000)) + 1;
    return Number.isFinite(days) && days > 0 ? days : 1;
  } catch {
    return 1;
  }
}

app.get('/api/summary', (req, res) => {
  const range = getDateRangeFromQuery(req);
  if (range?.error) {
    res.status(400).json({ error: range.error });
    return;
  }

  const hasRange = Boolean(range);
  const durationDays = hasRange ? daysBetweenDateOnlyInclusive(range.start, range.end) : 7;
  const windowLabel = hasRange ? `${durationDays}d` : '7d';

  const prevStart = hasRange
    ? db.prepare("SELECT date(?, '-' || ? || ' days') AS d").get(range.start, durationDays).d
    : null;
  const prevEnd = hasRange
    ? db.prepare("SELECT date(?, '-1 day') AS d").get(range.start).d
    : null;

  const appCount = hasRange
    ? db
        .prepare(
          `
            SELECT COUNT(*) AS count
            FROM applications
            WHERE datetime(COALESCE(applied_at, updated_at, created_at)) >= datetime(?)
              AND datetime(COALESCE(applied_at, updated_at, created_at)) < datetime(?, '+1 day')
          `
        )
        .get(range.start, range.end).count
    : db.prepare('SELECT COUNT(*) AS count FROM applications').get().count;

  const companyCount = hasRange
    ? db
        .prepare(
          `
            SELECT COUNT(*) AS count
            FROM companies
            WHERE datetime(created_at) >= datetime(?)
              AND datetime(created_at) < datetime(?, '+1 day')
          `
        )
        .get(range.start, range.end).count
    : db.prepare('SELECT COUNT(*) AS count FROM companies').get().count;

  const jobsCount = hasRange
    ? db
        .prepare(
          `
            SELECT COUNT(*) AS count
            FROM jobs
            WHERE datetime(collected_at) >= datetime(?)
              AND datetime(collected_at) < datetime(?, '+1 day')
          `
        )
        .get(range.start, range.end).count
    : db.prepare('SELECT COUNT(*) AS count FROM jobs').get().count;

  const projectCount = hasRange
    ? db
        .prepare(
          `
            SELECT COUNT(*) AS count
            FROM projects
            WHERE datetime(COALESCE(last_commit_at, updated_at, created_at)) >= datetime(?)
              AND datetime(COALESCE(last_commit_at, updated_at, created_at)) < datetime(?, '+1 day')
          `
        )
        .get(range.start, range.end).count
    : db.prepare('SELECT COUNT(*) AS count FROM projects').get().count;
  const upcomingEvents = db
    .prepare(`
      SELECT COUNT(*) AS count
      FROM events
      WHERE status = 'pending'
        AND datetime(event_date) >= datetime('now')
        AND datetime(event_date) <= datetime('now', '+14 days')
    `)
    .get().count;
  const appStatus = hasRange
    ? db
        .prepare(
          `
            SELECT status, COUNT(*) AS count
            FROM applications
            WHERE datetime(COALESCE(applied_at, updated_at, created_at)) >= datetime(?)
              AND datetime(COALESCE(applied_at, updated_at, created_at)) < datetime(?, '+1 day')
            GROUP BY status
            ORDER BY count DESC
          `
        )
        .all(range.start, range.end)
    : db
        .prepare(
          `
            SELECT status, COUNT(*) AS count
            FROM applications
            GROUP BY status
            ORDER BY count DESC
          `
        )
        .all();

  const applicationTrendRow = hasRange
    ? db
        .prepare(
          `
            SELECT
              SUM(
                CASE
                  WHEN datetime(COALESCE(applied_at, updated_at, created_at)) >= datetime(?)
                    AND datetime(COALESCE(applied_at, updated_at, created_at)) < datetime(?, '+1 day')
                  THEN 1 ELSE 0
                END
              ) AS current_count,
              SUM(
                CASE
                  WHEN datetime(COALESCE(applied_at, updated_at, created_at)) >= datetime(?)
                    AND datetime(COALESCE(applied_at, updated_at, created_at)) < datetime(?, '+1 day')
                  THEN 1 ELSE 0
                END
              ) AS previous_count
            FROM applications
          `
        )
        .get(range.start, range.end, prevStart, prevEnd)
    : db
        .prepare(
          `
            SELECT
              SUM(
                CASE
                  WHEN datetime(COALESCE(applied_at, updated_at, created_at)) >= datetime('now', '-7 days')
                  THEN 1 ELSE 0
                END
              ) AS current_count,
              SUM(
                CASE
                  WHEN datetime(COALESCE(applied_at, updated_at, created_at)) >= datetime('now', '-14 days')
                    AND datetime(COALESCE(applied_at, updated_at, created_at)) < datetime('now', '-7 days')
                  THEN 1 ELSE 0
                END
              ) AS previous_count
            FROM applications
          `
        )
        .get();

  const companyTrendRow = hasRange
    ? db
        .prepare(
          `
            SELECT
              SUM(
                CASE
                  WHEN datetime(created_at) >= datetime(?)
                    AND datetime(created_at) < datetime(?, '+1 day')
                  THEN 1 ELSE 0
                END
              ) AS current_count,
              SUM(
                CASE
                  WHEN datetime(created_at) >= datetime(?)
                    AND datetime(created_at) < datetime(?, '+1 day')
                  THEN 1 ELSE 0
                END
              ) AS previous_count
            FROM companies
          `
        )
        .get(range.start, range.end, prevStart, prevEnd)
    : db
        .prepare(
          `
            SELECT
              SUM(CASE WHEN datetime(created_at) >= datetime('now', '-7 days') THEN 1 ELSE 0 END) AS current_count,
              SUM(
                CASE
                  WHEN datetime(created_at) >= datetime('now', '-14 days')
                    AND datetime(created_at) < datetime('now', '-7 days')
                  THEN 1 ELSE 0
                END
              ) AS previous_count
            FROM companies
          `
        )
        .get();

  const jobsTrendRow = hasRange
    ? db
        .prepare(
          `
            SELECT
              SUM(
                CASE
                  WHEN datetime(collected_at) >= datetime(?)
                    AND datetime(collected_at) < datetime(?, '+1 day')
                  THEN 1 ELSE 0
                END
              ) AS current_count,
              SUM(
                CASE
                  WHEN datetime(collected_at) >= datetime(?)
                    AND datetime(collected_at) < datetime(?, '+1 day')
                  THEN 1 ELSE 0
                END
              ) AS previous_count
            FROM jobs
          `
        )
        .get(range.start, range.end, prevStart, prevEnd)
    : db
        .prepare(
          `
            SELECT
              SUM(CASE WHEN datetime(collected_at) >= datetime('now', '-7 days') THEN 1 ELSE 0 END) AS current_count,
              SUM(
                CASE
                  WHEN datetime(collected_at) >= datetime('now', '-14 days')
                    AND datetime(collected_at) < datetime('now', '-7 days')
                  THEN 1 ELSE 0
                END
              ) AS previous_count
            FROM jobs
          `
        )
        .get();

  const projectsTrendRow = hasRange
    ? db
        .prepare(
          `
            SELECT
              SUM(
                CASE
                  WHEN datetime(COALESCE(last_commit_at, updated_at, created_at)) >= datetime(?)
                    AND datetime(COALESCE(last_commit_at, updated_at, created_at)) < datetime(?, '+1 day')
                  THEN 1 ELSE 0
                END
              ) AS current_count,
              SUM(
                CASE
                  WHEN datetime(COALESCE(last_commit_at, updated_at, created_at)) >= datetime(?)
                    AND datetime(COALESCE(last_commit_at, updated_at, created_at)) < datetime(?, '+1 day')
                  THEN 1 ELSE 0
                END
              ) AS previous_count
            FROM projects
          `
        )
        .get(range.start, range.end, prevStart, prevEnd)
    : db
        .prepare(
          `
            SELECT
              SUM(
                CASE
                  WHEN datetime(COALESCE(last_commit_at, updated_at, created_at)) >= datetime('now', '-7 days')
                  THEN 1 ELSE 0
                END
              ) AS current_count,
              SUM(
                CASE
                  WHEN datetime(COALESCE(last_commit_at, updated_at, created_at)) >= datetime('now', '-14 days')
                    AND datetime(COALESCE(last_commit_at, updated_at, created_at)) < datetime('now', '-7 days')
                  THEN 1 ELSE 0
                END
              ) AS previous_count
            FROM projects
          `
        )
        .get();

  const calendarLoadTrendRow = hasRange
    ? db
        .prepare(
          `
            SELECT
              SUM(
                CASE
                  WHEN datetime(event_date) >= datetime(?)
                    AND datetime(event_date) < datetime(?, '+1 day')
                  THEN 1 ELSE 0
                END
              ) AS current_count,
              SUM(
                CASE
                  WHEN datetime(event_date) >= datetime(?)
                    AND datetime(event_date) < datetime(?, '+1 day')
                  THEN 1 ELSE 0
                END
              ) AS previous_count
            FROM events
          `
        )
        .get(range.start, range.end, prevStart, prevEnd)
    : db
        .prepare(
          `
            SELECT
              SUM(
                CASE
                  WHEN datetime(event_date) >= datetime('now')
                    AND datetime(event_date) < datetime('now', '+14 days')
                  THEN 1 ELSE 0
                END
              ) AS current_count,
              SUM(
                CASE
                  WHEN datetime(event_date) >= datetime('now', '-14 days')
                    AND datetime(event_date) < datetime('now')
                  THEN 1 ELSE 0
                END
              ) AS previous_count
            FROM events
          `
        )
        .get();

  res.json({
    applications: appCount,
    companies: companyCount,
    jobs: jobsCount,
    projects: projectCount,
    upcomingEvents,
    applicationStatus: appStatus,
    ...(hasRange
      ? {
          range: {
            start: range.start,
            end: range.end,
            days: durationDays
          }
        }
      : {}),
    trends: {
      applications: buildTrend(
        applicationTrendRow?.current_count,
        applicationTrendRow?.previous_count,
        windowLabel
      ),
      companies: buildTrend(companyTrendRow?.current_count, companyTrendRow?.previous_count, windowLabel),
      jobs: buildTrend(jobsTrendRow?.current_count, jobsTrendRow?.previous_count, windowLabel),
      projects: buildTrend(projectsTrendRow?.current_count, projectsTrendRow?.previous_count, windowLabel),
      calendarLoad: buildTrend(
        calendarLoadTrendRow?.current_count,
        calendarLoadTrendRow?.previous_count,
        hasRange ? windowLabel : '14d'
      )
    }
  });
});

app.get('/api/applications', (req, res) => {
  const status = req.query.status ? String(req.query.status) : null;
  const limit = Number(req.query.limit || 200);
  const range = getDateRangeFromQuery(req);
  if (range?.error) {
    res.status(400).json({ error: range.error });
    return;
  }

  let query = `
    SELECT
      a.id,
      a.source,
      a.source_record_id,
      a.role,
      a.status,
      a.location,
      a.remote_type,
      a.url,
      a.salary_min,
      a.salary_max,
      a.applied_at,
      a.notes,
      a.created_at,
      a.updated_at,
      c.name AS company_name,
      c.website AS company_website
    FROM applications a
    JOIN companies c ON c.id = a.company_id
  `;
  const params = [];

  const whereParts = [];
  if (status && status !== 'all') {
    whereParts.push('a.status = ?');
    params.push(status);
  }

  if (range) {
    whereParts.push(
      "datetime(COALESCE(a.applied_at, a.updated_at, a.created_at)) >= datetime(?) AND datetime(COALESCE(a.applied_at, a.updated_at, a.created_at)) < datetime(?, '+1 day')"
    );
    params.push(range.start, range.end);
  }

  if (whereParts.length) {
    query += ` WHERE ${whereParts.join(' AND ')}`;
  }

  query += ' ORDER BY datetime(COALESCE(a.applied_at, a.updated_at, a.created_at)) DESC LIMIT ?';
  params.push(Number.isFinite(limit) ? Math.max(1, Math.min(limit, 5000)) : 200);

  const rows = db
    .prepare(query)
    .all(...params)
    .filter((row) => validateApplicationContent(row.company_name, row.role, row.url).ok);
  res.json(rows);
});

app.post('/api/applications', (req, res) => {
  const body = req.body || {};
  const companyName = String(body.company || '').trim();
  const role = String(body.role || '').trim();

  if (!companyName || !role) {
    res.status(400).json({ error: 'company and role are required' });
    return;
  }

  const contentValidation = validateApplicationContent(companyName, role, body.url || null);
  if (!contentValidation.ok) {
    res.status(400).json({ error: contentValidation.error });
    return;
  }

  const companyId = ensureCompany(companyName);
  if (!companyId) {
    res.status(400).json({ error: 'invalid company' });
    return;
  }

  const applicationId = createManualApplication({
    companyId,
    role,
    status: normalizeStatus(body.status, 'researching'),
    location: body.location || null,
    remoteType: normalizeRemoteType(body.remote_type, 'unknown'),
    url: body.url || null,
    salaryMin: body.salary_min || null,
    salaryMax: body.salary_max || null,
    appliedAt: body.applied_at || null,
    notes: body.notes || null
  });

  res.status(201).json({ ok: true, applicationId });
});

app.patch('/api/applications/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: 'invalid id' });
    return;
  }

  const updates = [];
  const values = [];
  const body = req.body || {};

  if (body.status !== undefined) {
    updates.push('status = ?');
    values.push(body.status);
  }
  if (body.notes !== undefined) {
    updates.push('notes = ?');
    values.push(body.notes);
  }
  if (body.remote_type !== undefined) {
    updates.push('remote_type = ?');
    values.push(body.remote_type);
  }

  if (updates.length === 0) {
    res.status(400).json({ error: 'no supported fields to update' });
    return;
  }

  updates.push('updated_at = CURRENT_TIMESTAMP');
  values.push(id);

  db.prepare(`
    UPDATE applications
    SET ${updates.join(', ')}
    WHERE id = ?
  `).run(...values);

  res.json({ ok: true });
});

app.get('/api/founder-signals', (req, res) => {
  const followsYouOnly = toBoolean(
    req.query.followsYou ?? req.query.follows_you ?? req.query.followsYouOnly,
    false
  );
  const rows = followsYouOnly ? selectFounderFollowedSignals.all() : selectFounderSignals.all();
  res.json(rows.map(transformFounderSignalRow));
});

app.post('/api/founder-signals', (req, res) => {
  const payload = normalizeFounderSignalPayload(req.body || {});
  if (!payload.twitter_handle) {
    res.status(400).json({ error: 'twitterHandle is required' });
    return;
  }
  if (!payload.company_name) {
    res.status(400).json({ error: 'companyName is required' });
    return;
  }

  upsertFounderSignal.run(payload);
  const socialPayload = toSocialFounderPayload(payload);
  if (socialPayload.twitter_handle && socialPayload.company_name) {
    upsertSocialSignal.run(socialPayload);
  }
  const row = db.prepare(
    `SELECT * FROM founder_company_signals WHERE twitter_handle = ? AND company_name = ? LIMIT 1`
  ).get(payload.twitter_handle, payload.company_name);
  res.status(201).json({ ok: true, signal: transformFounderSignalRow(row) });
});

app.post('/api/founder-signals/import', (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  if (!items.length) {
    res.status(400).json({ error: 'items array is required' });
    return;
  }

  const insertMany = db.transaction((rows) => {
    let accepted = 0;
    let skipped = 0;
    for (const raw of rows) {
      const payload = normalizeFounderSignalPayload(raw || {});
      if (!payload.twitter_handle || !payload.company_name) {
        skipped += 1;
        continue;
      }
      upsertFounderSignal.run(payload);
      const socialPayload = toSocialFounderPayload(payload);
      if (socialPayload.twitter_handle && socialPayload.company_name) {
        upsertSocialSignal.run(socialPayload);
      }
      accepted += 1;
    }
    return { accepted, skipped };
  });

  const result = insertMany(items);
  res.json({ ok: true, ...result, received: items.length });
});

app.delete('/api/founder-signals/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: 'invalid id' });
    return;
  }
  const existing = selectFounderSignalById.get(id);
  deleteFounderSignalById.run(id);
  if (existing?.twitter_handle && existing?.company_name) {
    deleteSocialSignalByKey.run(
      normalizeTwitterHandle(existing.twitter_handle),
      clipOptional(existing.company_name, 240),
      'founder'
    );
  }
  res.json({ ok: true });
});

app.get('/api/social-signals', (req, res) => {
  const followsYouOnly = toBoolean(
    req.query.followsYou ?? req.query.follows_you ?? req.query.followsYouOnly,
    false
  );
  const includeLegacyFounder = toBoolean(
    req.query.includeLegacy ?? req.query.include_legacy ?? req.query.legacyFounder,
    true
  );
  const limitInput = Number(req.query.limit || 500);
  const limit = Number.isFinite(limitInput) ? Math.max(20, Math.min(limitInput, 5000)) : 500;
  const roleTypeRaw = clipOptional(req.query.roleType ?? req.query.role_type, 80);
  const roleType = roleTypeRaw ? normalizeSocialRoleType(roleTypeRaw, 'unknown') : null;

  const rows = includeLegacyFounder
    ? loadUnifiedSocialSignals({ followsYouOnly, limit })
    : followsYouOnly
      ? selectSocialFollowedSignals.all(limit)
      : selectSocialSignals.all(limit);

  const filtered = roleType
    ? rows.filter((row) => normalizeSocialRoleType(row.role_type, 'unknown') === roleType)
    : rows;
  res.json(filtered.map(transformSocialSignalRow));
});

app.post('/api/social-signals', (req, res) => {
  const payload = normalizeSocialSignalPayload(req.body || {});
  if (!payload.twitter_handle) {
    res.status(400).json({ error: 'twitterHandle is required' });
    return;
  }
  if (!payload.company_name) {
    res.status(400).json({ error: 'companyName is required' });
    return;
  }

  upsertSocialSignal.run(payload);
  if (payload.role_type === 'founder') {
    upsertFounderSignal.run({
      twitter_handle: payload.twitter_handle,
      company_name: payload.company_name,
      display_name: payload.display_name,
      follows_you: payload.follows_you,
      source: payload.source,
      notes: payload.notes
    });
  }
  const row = selectSocialSignalByKey.get(
    payload.twitter_handle,
    payload.company_name,
    payload.role_type
  );
  res.status(201).json({ ok: true, signal: transformSocialSignalRow(row) });
});

app.post('/api/social-signals/import', (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  if (!items.length) {
    res.status(400).json({ error: 'items array is required' });
    return;
  }

  const insertMany = db.transaction((rows) => {
    let accepted = 0;
    let skipped = 0;
    let mirroredFounders = 0;
    for (const raw of rows) {
      const payload = normalizeSocialSignalPayload(raw || {});
      if (!payload.twitter_handle || !payload.company_name) {
        skipped += 1;
        continue;
      }
      upsertSocialSignal.run(payload);
      accepted += 1;
      if (payload.role_type === 'founder') {
        upsertFounderSignal.run({
          twitter_handle: payload.twitter_handle,
          company_name: payload.company_name,
          display_name: payload.display_name,
          follows_you: payload.follows_you,
          source: payload.source,
          notes: payload.notes
        });
        mirroredFounders += 1;
      }
    }
    return { accepted, skipped, mirroredFounders };
  });

  const result = insertMany(items);
  res.json({ ok: true, ...result, received: items.length });
});

app.delete('/api/social-signals/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: 'invalid id' });
    return;
  }
  const existing = selectSocialSignalById.get(id);
  deleteSocialSignalById.run(id);
  if (
    existing &&
    normalizeSocialRoleType(existing.role_type, 'team') === 'founder' &&
    existing.twitter_handle &&
    existing.company_name
  ) {
    deleteFounderSignalByKey.run(
      normalizeTwitterHandle(existing.twitter_handle),
      clipOptional(existing.company_name, 240)
    );
  }
  res.json({ ok: true });
});

app.get('/api/jobs', (req, res) => {
  const limitInput = Number(req.query.limit || 100);
  const limit = Number.isFinite(limitInput) ? Math.max(1, Math.min(limitInput, 2000)) : 100;
  const mode = String(req.query.mode || '').trim().toLowerCase();
  const personalizeValue = String(req.query.personalize || '').trim().toLowerCase();
  const intelligenceValue = String(req.query.intelligence || '').trim().toLowerCase();
  const followerSignalsOnly = toBoolean(
    req.query.followerSignals ??
      req.query.follower_signals ??
      req.query.followerSignalsOnly ??
      req.query.founderFollowsYou ??
      req.query.founder_follows_you ??
      req.query.founderOnly,
    false
  );
  const personalize =
    mode === 'tinder' ||
    personalizeValue === '1' ||
    personalizeValue === 'true' ||
    personalizeValue === 'yes';
  const intelligence =
    mode === 'tinder' ||
    intelligenceValue === '1' ||
    intelligenceValue === 'true' ||
    intelligenceValue === 'yes';
  const basePoolLimit =
    intelligence || personalize || followerSignalsOnly
      ? Math.max(limit, Math.min(limit * 4, 1800), 260)
      : limit;
  const poolLimit = followerSignalsOnly ? Math.max(basePoolLimit, Math.max(limit * 8, 800)) : basePoolLimit;
  const range = getDateRangeFromQuery(req);
  if (range?.error) {
    res.status(400).json({ error: range.error });
    return;
  }

  const rows = range
    ? db
        .prepare(
          `
            SELECT
              j.*,
              c.website AS company_website
            FROM jobs j
            LEFT JOIN companies c ON c.name = j.company_name
            WHERE datetime(collected_at) >= datetime(?)
              AND datetime(collected_at) < datetime(?, '+1 day')
            ORDER BY COALESCE(match_score, 0) DESC, datetime(collected_at) DESC
            LIMIT ?
          `
        )
        .all(range.start, range.end, poolLimit)
    : db
        .prepare(
          `
            SELECT
              j.*,
              c.website AS company_website
            FROM jobs j
            LEFT JOIN companies c ON c.name = j.company_name
            ORDER BY COALESCE(match_score, 0) DESC, datetime(collected_at) DESC
            LIMIT ?
          `
        )
        .all(poolLimit);

  if (intelligence) {
    let ranked = annotateJobsWithIntelligence(rows, { personalize });
    if (followerSignalsOnly) {
      ranked = ranked.filter((row) => Number(row.follower_signal_count || 0) > 0);
    }
    res.json(ranked.slice(0, limit));
    return;
  }

  if (!personalize) {
    if (!followerSignalsOnly) {
      res.json(rows.slice(0, limit));
      return;
    }
    const withSignals = annotateJobsWithIntelligence(rows, { personalize: false }).filter(
      (row) => Number(row.follower_signal_count || 0) > 0
    );
    res.json(withSignals.slice(0, limit));
    return;
  }

  const profile = buildJobPreferenceProfile();
  let ranked = rows
    .map((row) => {
      const { rankingScore, preferenceScore } = scoreJobForUserPreferences(row, profile);
      return {
        ...row,
        ranking_score: Math.round(rankingScore * 1000) / 1000,
        preference_score: Math.round(preferenceScore * 1000) / 1000
      };
    })
    .sort((a, b) => {
      const byRank = Number(b.ranking_score || 0) - Number(a.ranking_score || 0);
      if (byRank !== 0) return byRank;
      const byMatch = Number(b.match_score || 0) - Number(a.match_score || 0);
      if (byMatch !== 0) return byMatch;
      return String(b.collected_at || '').localeCompare(String(a.collected_at || ''));
    });

  if (followerSignalsOnly) {
    ranked = annotateJobsWithIntelligence(ranked, { personalize: false }).filter(
      (row) => Number(row.follower_signal_count || 0) > 0
    );
  }

  res.json(ranked.slice(0, limit));
});

app.get('/api/jobs/intelligence', (req, res) => {
  const limitInput = Number(req.query.limit || 120);
  const limit = Number.isFinite(limitInput) ? Math.max(1, Math.min(limitInput, 500)) : 120;
  const mode = String(req.query.mode || '').trim().toLowerCase();
  const followerSignalsOnly = toBoolean(
    req.query.followerSignals ??
      req.query.follower_signals ??
      req.query.followerSignalsOnly ??
      req.query.founderFollowsYou ??
      req.query.founder_follows_you ??
      req.query.founderOnly,
    false
  );
  const onlyNew = toBoolean(req.query.onlyNew ?? req.query.only_new, mode === 'tinder');
  const poolLimit = followerSignalsOnly
    ? Math.max(limit * 9, 900)
    : Math.max(limit, Math.min(limit * 5, 2200), 360);

  let rows = db
    .prepare(`
      SELECT *
      FROM jobs
      ORDER BY COALESCE(match_score, 0) DESC, datetime(collected_at) DESC
      LIMIT ?
    `)
    .all(poolLimit);
  if (onlyNew) {
    rows = rows.filter((row) => normalizeJobStatus(row.status, 'new') === 'new');
  }

  let ranked = annotateJobsWithIntelligence(rows, { personalize: true });
  if (followerSignalsOnly) {
    ranked = ranked.filter((row) => Number(row.follower_signal_count || 0) > 0);
  }
  const jobs = ranked.slice(0, limit);
  const signalLinked = jobs.filter((job) => Number(job.signal_count || 0) > 0).length;
  const followerLinked = jobs.filter((job) => Number(job.follower_signal_count || 0) > 0).length;
  const sourceCount = new Set(
    jobs.map((job) => String(job.source || '').trim().toLowerCase()).filter(Boolean)
  ).size;

  res.json({
    jobs,
    meta: {
      onlyNew,
      followerSignalsOnly,
      sourceCount,
      signalLinked,
      followerLinked,
      totalCandidates: rows.length,
      returned: jobs.length,
      generatedAt: new Date().toISOString()
    }
  });
});

app.get('/api/jobs/sources', (req, res) => {
  const rows = db
    .prepare(
      `
      SELECT
        source,
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS new_count,
        SUM(CASE WHEN status = 'interested' THEN 1 ELSE 0 END) AS interested_count,
        SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END) AS hidden_count
      FROM jobs
      GROUP BY source
      ORDER BY total DESC, source ASC
    `
    )
    .all()
    .map((row) => ({
      source: row.source,
      total: Number(row.total || 0),
      new: Number(row.new_count || 0),
      interested: Number(row.interested_count || 0),
      hidden: Number(row.hidden_count || 0)
    }));
  res.json(rows);
});

app.post('/api/jobs/ingest-sources', async (req, res) => {
  const maxPerSourceInput = Number(req.body?.maxPerSource || 120);
  const maxPerSource = Number.isFinite(maxPerSourceInput)
    ? Math.max(20, Math.min(maxPerSourceInput, 400))
    : 120;

  try {
    const result = await ingestExternalJobSources(db, { maxPerSource });
    res.json({ ok: true, ...result });
  } catch (error) {
    res.status(500).json({ error: `Source ingestion failed: ${error.message}` });
  }
});

app.patch('/api/jobs/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: 'invalid id' });
    return;
  }

  const body = req.body || {};
  const status = normalizeJobStatus(body.status, '');
  if (!status) {
    res.status(400).json({ error: 'status is required' });
    return;
  }

  db.prepare('UPDATE jobs SET status = ? WHERE id = ?').run(status, id);
  res.json({ ok: true });
});

app.post('/api/jobs/:id/mark-viewed', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: 'invalid id' });
    return;
  }

  const job = db.prepare('SELECT id, viewed_at FROM jobs WHERE id = ?').get(id);
  if (!job) {
    res.status(404).json({ error: 'job not found' });
    return;
  }

  if (!job.viewed_at) {
    db.prepare('UPDATE jobs SET viewed_at = CURRENT_TIMESTAMP WHERE id = ?').run(id);
  }

  res.json({ ok: true, viewed: true });
});

app.post('/api/jobs/:id/create-application', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: 'invalid id' });
    return;
  }

  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  if (!job) {
    res.status(404).json({ error: 'job not found' });
    return;
  }

  const companyName = String(job.company_name || '').trim();
  const roleName = String(job.title || '').trim();
  if (!companyName || !roleName) {
    res.status(400).json({ error: 'job missing company/title' });
    return;
  }

  const contentValidation = validateApplicationContent(companyName, roleName, job.url || null);
  if (!contentValidation.ok) {
    res.status(400).json({ error: contentValidation.error });
    return;
  }

  const companyId = ensureCompany(companyName);
  if (!companyId) {
    res.status(400).json({ error: 'invalid company' });
    return;
  }

  const body = req.body || {};
  const appStatus = normalizeStatus(body.status, 'lead');
  const nextJobStatus = normalizeJobStatus(body.job_status, 'interested');
  const notes = clipText(
    `Created from job radar (job ${job.id})\nSource: ${job.source}\nMatch Score: ${job.match_score ?? 'n/a'}`,
    2000
  );

  const applicationId = createManualApplication({
    companyId,
    role: roleName,
    status: appStatus,
    location: job.location || null,
    remoteType: normalizeRemoteType(job.remote_type, 'unknown'),
    url: job.url || null,
    salaryMin: null,
    salaryMax: null,
    appliedAt: null,
    notes,
    sourceRecordId: `job:${job.id}:${Date.now()}`
  });

  db.prepare('UPDATE jobs SET status = ? WHERE id = ?').run(nextJobStatus, job.id);

  res.status(201).json({ ok: true, applicationId });
});

app.get('/api/projects', (req, res) => {
  const limit = Number(req.query.limit || 100);
  const rows = db
    .prepare(`
      SELECT *
      FROM projects
      ORDER BY COALESCE(score, 0) DESC, datetime(updated_at) DESC
      LIMIT ?
    `)
    .all(Number.isFinite(limit) ? Math.max(1, Math.min(limit, 500)) : 100);
  res.json(rows);
});

app.get('/api/events', (req, res) => {
  const limit = Number(req.query.limit || 100);
  const range = getDateRangeFromQuery(req);
  if (range?.error) {
    res.status(400).json({ error: range.error });
    return;
  }

  const cap = Number.isFinite(limit) ? Math.max(1, Math.min(limit, 5000)) : 100;
  const rows = range
    ? db
        .prepare(
          `
            SELECT
              e.*,
              a.role,
              c.name AS company_name
            FROM events e
            LEFT JOIN applications a ON a.id = e.application_id
            LEFT JOIN companies c ON c.id = a.company_id
            WHERE datetime(e.event_date) >= datetime(?)
              AND datetime(e.event_date) < datetime(?, '+1 day')
            ORDER BY datetime(e.event_date) ASC
            LIMIT ?
          `
        )
        .all(range.start, range.end, cap)
    : db
        .prepare(
          `
            SELECT
              e.*,
              a.role,
              c.name AS company_name
            FROM events e
            LEFT JOIN applications a ON a.id = e.application_id
            LEFT JOIN companies c ON c.id = a.company_id
            ORDER BY datetime(e.event_date) ASC
            LIMIT ?
          `
        )
        .all(cap);
  res.json(rows);
});

app.get('/api/capture/drafts', (req, res) => {
  const limit = Number(req.query.limit || 100);
  const rows = selectCaptureDrafts.all(
    Number.isFinite(limit) ? Math.max(1, Math.min(limit, 500)) : 100
  );
  res.json(rows.map(transformCaptureDraft));
});

app.get('/api/capture/events', (req, res) => {
  const limit = Number(req.query.limit || 100);
  const rows = selectCaptureEvents.all(
    Number.isFinite(limit) ? Math.max(1, Math.min(limit, 500)) : 100
  );
  const transformed = rows.map((row) => ({
    id: row.id,
    eventType: row.event_type,
    formKey: row.form_key,
    sourceUrl: row.source_url,
    payload: parseJson(row.payload_json, {}) || {},
    createdAt: row.created_at
  }));
  res.json(transformed);
});

app.get('/api/capture/draft', (req, res) => {
  const formKey = String(req.query.formKey || '').trim();
  const sourceUrl = String(req.query.sourceUrl || '').trim();
  let row = null;

  if (formKey) {
    row = selectCaptureDraftByFormKey.get(formKey);
  } else if (sourceUrl) {
    row = selectCaptureDraftBySourceUrl.get(sourceUrl);
  }

  if (!row) {
    res.json({ draft: null });
    return;
  }

  res.json({ draft: transformCaptureDraft(row) });
});

app.post('/api/capture/draft', (req, res) => {
  const body = req.body || {};
  const formKey = String(body.formKey || '').trim();
  const sourceUrl = String(body.sourceUrl || '').trim();
  if (!formKey || !sourceUrl) {
    res.status(400).json({ error: 'formKey and sourceUrl are required' });
    return;
  }

  const { host, path } = parseUrlParts(sourceUrl);
  const fields = toObject(body.fields);
  const pageContext = toObject(body.pageContext);

  upsertCaptureDraft.run({
    form_key: formKey,
    source_url: sourceUrl,
    source_host: host || body.sourceHost || null,
    source_path: path || body.sourcePath || null,
    page_title: clipText(body.pageTitle || '', 500) || null,
    company_hint: clipText(body.companyHint || '', 250) || null,
    role_hint: clipText(body.roleHint || '', 250) || null,
    fields_json: JSON.stringify(fields),
    page_context_json: JSON.stringify(pageContext)
  });

  insertCaptureEvent.run({
    event_type: 'draft_saved',
    form_key: formKey,
    source_url: sourceUrl,
    payload_json: JSON.stringify({
      fieldCount: Object.keys(fields).length,
      pageTitle: body.pageTitle || null
    })
  });

  const row = selectCaptureDraftByFormKey.get(formKey);
  res.status(201).json({ ok: true, draft: transformCaptureDraft(row) });
});

app.post('/api/capture/event', (req, res) => {
  const body = req.body || {};
  const eventType = normalizeCaptureEventType(body.eventType, 'draft_saved');
  const formKey = body.formKey ? String(body.formKey) : null;
  const sourceUrl = body.sourceUrl ? String(body.sourceUrl) : null;
  const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};

  insertCaptureEvent.run({
    event_type: eventType,
    form_key: formKey,
    source_url: sourceUrl,
    payload_json: JSON.stringify(payload)
  });

  res.status(201).json({ ok: true });
});

app.post('/api/capture/create-application', (req, res) => {
  const body = req.body || {};
  const formKey = String(body.formKey || '').trim();
  if (!formKey) {
    res.status(400).json({ error: 'formKey is required' });
    return;
  }

  const draftRow = selectCaptureDraftByFormKey.get(formKey);
  if (!draftRow) {
    res.status(404).json({ error: 'draft not found' });
    return;
  }

  const pageContext = parseJson(draftRow.page_context_json, {}) || {};
  const companyName = String(
    body.company || draftRow.company_hint || pageContext.companyName || ''
  ).trim();
  const role = String(body.role || draftRow.role_hint || pageContext.roleName || '').trim();

  if (!companyName || !role) {
    res.status(400).json({ error: 'company and role are required (not enough capture hints)' });
    return;
  }

  const contentValidation = validateApplicationContent(
    companyName,
    role,
    body.url || draftRow.source_url || null
  );
  if (!contentValidation.ok) {
    res.status(400).json({ error: contentValidation.error });
    return;
  }

  const companyId = ensureCompany(companyName);
  if (!companyId) {
    res.status(400).json({ error: 'invalid company' });
    return;
  }

  const capturedFields = parseJson(draftRow.fields_json, {}) || {};
  const baseNotes = `Created from userscript draft ${formKey}`;
  const notes = clipText(
    `${baseNotes}\n\nCaptured Fields:\n${JSON.stringify(capturedFields, null, 2)}`,
    12000
  );

  const applicationId = createManualApplication({
    companyId,
    role,
    status: normalizeStatus(body.status, 'lead'),
    location: body.location || null,
    remoteType: normalizeRemoteType(body.remote_type, 'unknown'),
    url: body.url || draftRow.source_url || null,
    salaryMin: body.salary_min || null,
    salaryMax: body.salary_max || null,
    appliedAt: body.applied_at || null,
    notes,
    sourceRecordId: `capture:${formKey}:${Date.now()}`
  });

  insertCaptureEvent.run({
    event_type: 'application_created',
    form_key: formKey,
    source_url: draftRow.source_url,
    payload_json: JSON.stringify({
      applicationId,
      companyName,
      role
    })
  });

  res.status(201).json({ ok: true, applicationId });
});

app.post('/api/import-legacy', (req, res) => {
  try {
    const reset = Boolean(req.body?.reset);
    const result = importLegacyData({ reset });
    res.json({ ok: true, result });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.get('/api/automation/status', (_req, res) => {
  res.json(getAutomationStatus(db));
});

app.get('/api/automation/history', (req, res) => {
  const limit = Number(req.query.limit || 10);
  res.json(getAutomationHistory(db, limit));
});

app.get('/api/automation/runs/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: 'invalid id' });
    return;
  }

  const run = getAutomationRun(db, id);
  if (!run) {
    res.status(404).json({ error: 'automation run not found' });
    return;
  }

  res.json(run);
});

app.post('/api/automation/run', (req, res) => {
  try {
    const profile = String(req.body?.profile || 'full');
    const run = triggerAutomationRun(db, profile, { triggeredBy: 'api' });
    res.status(202).json({ ok: true, run });
  } catch (error) {
    res.status(409).json({ ok: false, error: error.message });
  }
});

app.get('/api/profile/context', (_req, res) => {
  res.json(buildProfileContext());
});

app.get('/api/resumes', (_req, res) => {
  const rows = selectResumeList.all();
  res.json(rows.map(transformResumeRow));
});

app.get('/api/resumes/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: 'invalid id' });
    return;
  }
  const row = selectResumeById.get(id);
  if (!row) {
    res.status(404).json({ error: 'resume not found' });
    return;
  }
  res.json(transformResumeRow(row));
});

app.post('/api/resumes', (req, res) => {
  const payload = sanitizeResumePayload(req.body || {});
  const result = insertResume.run(payload);
  const id = Number(result.lastInsertRowid);
  const created = selectResumeById.get(id);
  res.status(201).json({ ok: true, resume: transformResumeRow(created) });
});

app.put('/api/resumes/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: 'invalid id' });
    return;
  }

  const existing = selectResumeById.get(id);
  if (!existing) {
    res.status(404).json({ error: 'resume not found' });
    return;
  }

  const payload = sanitizeResumePayload(req.body || {});
  updateResumeById.run({ ...payload, id });
  const updated = selectResumeById.get(id);
  res.json({ ok: true, resume: transformResumeRow(updated) });
});

app.delete('/api/resumes/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: 'invalid id' });
    return;
  }
  deleteResumeById.run(id);
  res.json({ ok: true });
});

app.get('/api/docs', (req, res) => {
  const query = String(req.query.q || '').trim();
  const category = String(req.query.category || 'all').trim();
  const sections = searchDocsSections(query, category);
  res.json({
    query,
    category,
    total: sections.length,
    sections
  });
});

app.get('/api/docs/:slug', (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const section = DOC_SECTIONS.find((entry) => entry.slug === slug);
  if (!section) {
    res.status(404).json({ error: 'doc not found' });
    return;
  }
  res.json({ ...section });
});

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.sendFile(join(PUBLIC_DIR, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Unified Career App listening on http://localhost:${PORT}`);
});

// Automation scheduling with rate limit protection
const MINIMUM_INTERVAL_MINUTES = 120; // Enforce minimum 2 hour interval to respect APIs
const automationIntervalMinutes = Number(process.env.AUTOMATION_INTERVAL_MINUTES || 0);
if (Number.isFinite(automationIntervalMinutes) && automationIntervalMinutes > 0) {
  const safeInterval = Math.max(automationIntervalMinutes, MINIMUM_INTERVAL_MINUTES);

  if (safeInterval > automationIntervalMinutes) {
    console.log(`⚠️  Requested interval ${automationIntervalMinutes}m is too aggressive.`);
    console.log(`   Enforcing minimum safe interval of ${MINIMUM_INTERVAL_MINUTES}m to respect API rate limits.`);
  }

  setInterval(() => {
    try {
      triggerAutomationRun(db, 'full', { triggeredBy: 'scheduler' });
    } catch {
      // Skip if a run is already active.
    }
  }, safeInterval * 60 * 1000);
  console.log(`✓ Automation scheduler enabled: every ${safeInterval} minute(s)`);
}

if (process.env.AUTOMATION_RUN_ON_START === 'true') {
  try {
    triggerAutomationRun(db, 'full', { triggeredBy: 'startup' });
    console.log('Startup automation run triggered.');
  } catch {
    // Ignore startup trigger failure if another run is already active.
  }
}

process.on('SIGINT', () => {
  db.close();
  process.exit(0);
});
