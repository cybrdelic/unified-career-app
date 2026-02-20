import Database from 'better-sqlite3';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDb } from './db.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = dirname(SRC_DIR);
const WORKSPACE_ROOT = dirname(APP_ROOT);

const DEFAULT_JARVIS_DB_PATH = join(WORKSPACE_ROOT, 'jarvis', 'db', 'jarvis.db');
const DEFAULT_JJUGG_DB_PATH = join(WORKSPACE_ROOT, 'portfolio', 'jjugg', 'database', 'jjugg.db');

function tableExists(db, tableName) {
  const row = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(tableName);
  return Boolean(row);
}

function columnExists(db, tableName, columnName) {
  if (!tableExists(db, tableName)) return false;
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
  return columns.some((column) => column.name === columnName);
}

function normalizeStatus(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (!raw) return 'researching';

  if (raw === 'lead') return 'lead';
  if (raw === 'researching') return 'researching';
  if (raw === 'ready') return 'researching';
  if (raw === 'applied') return 'applied';
  if (raw === 'screening') return 'interview';
  if (raw === 'interview' || raw === 'interviewing') return 'interview';
  if (raw === 'offer') return 'offer';
  if (raw === 'rejected') return 'rejected';
  if (raw === 'withdrawn') return 'withdrawn';
  if (raw === 'hidden' || raw === 'expired' || raw === 'archived') return 'archived';

  return 'researching';
}

function normalizeRemoteType(remoteType, location, remoteFlag) {
  const remoteText = String(remoteType || '').trim().toLowerCase();
  const locationText = String(location || '').trim().toLowerCase();

  if (remoteText === 'remote' || remoteText === 'hybrid' || remoteText === 'onsite') {
    return remoteText;
  }

  if (remoteFlag === 1 || remoteFlag === true) {
    return 'remote';
  }

  if (locationText.includes('remote')) {
    return 'remote';
  }

  if (locationText.includes('hybrid')) {
    return 'hybrid';
  }

  if (locationText.length > 0) {
    return 'onsite';
  }

  return 'unknown';
}

function normalizeEventType(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (raw === 'interview') return 'interview';
  if (raw === 'follow_up' || raw === 'follow-up') return 'follow_up';
  if (raw === 'deadline') return 'deadline';
  if (raw === 'networking') return 'networking';
  return 'other';
}

function parseJsonArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === 'object') {
      return Object.values(parsed).flatMap((entry) => {
        if (Array.isArray(entry)) return entry;
        if (entry == null) return [];
        return [entry];
      });
    }
  } catch {
    return [];
  }
  return [];
}

function openLegacyDb(dbPath) {
  if (!existsSync(dbPath)) return null;

  const openAndValidate = (path, options) => {
    const db = new Database(path, options);
    try {
      db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' LIMIT 1").get();
      return db;
    } catch (error) {
      db.close();
      throw error;
    }
  };

  try {
    return openAndValidate(dbPath, { readonly: true, fileMustExist: true });
  } catch {
    const tempDir = join(APP_ROOT, 'tmp-import');
    if (!existsSync(tempDir)) {
      mkdirSync(tempDir, { recursive: true });
    }
    const copyPath = join(tempDir, `${basename(dbPath)}.copy.db`);
    copyFileSync(dbPath, copyPath);
    return openAndValidate(copyPath, { fileMustExist: true });
  }
}

function resetUnifiedTables(unifiedDb) {
  unifiedDb.exec(`
    DELETE FROM events;
    DELETE FROM applications;
    DELETE FROM jobs;
    DELETE FROM projects;
    DELETE FROM skills;
    DELETE FROM companies;
  `);
}

function createCompanyResolver(unifiedDb) {
  const cache = new Map();
  const selectByName = unifiedDb.prepare(
    'SELECT id FROM companies WHERE lower(name) = lower(?)'
  );
  const insertCompany = unifiedDb.prepare(`
    INSERT INTO companies (name, website, industry, notes, created_at, updated_at)
    VALUES (@name, @website, @industry, @notes, COALESCE(@created_at, CURRENT_TIMESTAMP), COALESCE(@updated_at, CURRENT_TIMESTAMP))
  `);
  const updateCompany = unifiedDb.prepare(`
    UPDATE companies
    SET website = COALESCE(website, @website),
        industry = COALESCE(industry, @industry),
        notes = COALESCE(notes, @notes),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = @id
  `);

  return function resolveCompany(name, details = {}) {
    const normalizedName = String(name || '').trim();
    if (!normalizedName) return null;

    const key = normalizedName.toLowerCase();
    if (cache.has(key)) return cache.get(key);

    let row = selectByName.get(normalizedName);
    if (!row) {
      insertCompany.run({
        name: normalizedName,
        website: details.website || null,
        industry: details.industry || null,
        notes: details.notes || null,
        created_at: details.created_at || null,
        updated_at: details.updated_at || null
      });
      row = selectByName.get(normalizedName);
    } else {
      updateCompany.run({
        id: row.id,
        website: details.website || null,
        industry: details.industry || null,
        notes: details.notes || null
      });
    }

    cache.set(key, row.id);
    return row.id;
  };
}

function importJarvisData(legacyDb, unifiedDb, helpers, stats) {
  const {
    resolveCompany,
    upsertApplication,
    upsertEvent,
    upsertJob,
    upsertProject,
    upsertSkill,
    appIdMap
  } = helpers;

  if (tableExists(legacyDb, 'companies')) {
    const companies = legacyDb.prepare('SELECT * FROM companies').all();
    for (const company of companies) {
      const website = company.domain ? `https://${company.domain}` : null;
      const companyId = resolveCompany(company.name, {
        website,
        industry: company.category || null,
        notes: company.notes || null,
        created_at: company.created_at || null,
        updated_at: company.updated_at || null
      });
      if (companyId) stats.companies += 1;
    }
  }

  if (tableExists(legacyDb, 'applications')) {
    const applications = legacyDb.prepare('SELECT * FROM applications').all();
    for (const application of applications) {
      const companyName = String(application.company || '').trim();
      if (!companyName) continue;

      const companyId = resolveCompany(companyName);
      if (!companyId) continue;

      const unifiedApplicationId = upsertApplication({
        source: 'jarvis',
        source_record_id: String(application.id),
        company_id: companyId,
        role: application.role || 'Untitled Role',
        status: normalizeStatus(application.status),
        location: application.location || null,
        remote_type: normalizeRemoteType(application.remote_type, application.location, null),
        url: application.url || null,
        salary_min: application.salary_min || null,
        salary_max: application.salary_max || null,
        applied_at: application.applied_at || application.created_at || null,
        notes: application.notes || null,
        created_at: application.created_at || null,
        updated_at: application.updated_at || null
      });

      if (unifiedApplicationId) {
        appIdMap.jarvis.set(String(application.id), unifiedApplicationId);
        stats.applications += 1;
      }

      if (application.next_action_date) {
        upsertEvent({
          source: 'jarvis',
          source_record_id: `next_action_${application.id}`,
          application_id: unifiedApplicationId || null,
          title: application.next_action || 'Follow up',
          event_type: 'follow_up',
          event_date: application.next_action_date,
          status: 'pending',
          notes: null,
          created_at: application.updated_at || application.created_at || null
        });
        stats.events += 1;
      }
    }
  }

  if (tableExists(legacyDb, 'jobs')) {
    const jobs = legacyDb.prepare('SELECT * FROM jobs').all();
    for (const job of jobs) {
      upsertJob({
        source: job.source || 'jarvis',
        external_id: job.external_id != null ? String(job.external_id) : null,
        title: job.title || 'Untitled Job',
        company_name: job.company || 'Unknown Company',
        location: job.location || null,
        remote_type: normalizeRemoteType(job.remote_type, job.location, null),
        url: job.url || null,
        match_score: job.match_score != null ? Number(job.match_score) : null,
        status: job.status || 'new',
        collected_at: job.scraped_at || job.updated_at || job.created_at || null
      });
      stats.jobs += 1;
    }
  }

  if (tableExists(legacyDb, 'projects')) {
    const projects = legacyDb.prepare('SELECT * FROM projects').all();
    for (const project of projects) {
      upsertProject({
        source: 'jarvis',
        source_record_id: String(project.id),
        name: project.name || 'Unnamed Project',
        path: project.path || null,
        score: project.score != null ? Number(project.score) : null,
        tier: project.portfolio_tier || null,
        last_commit_at: project.last_commit_date || null,
        analysis_notes: project.description || null,
        created_at: project.created_at || project.discovered_at || null,
        updated_at: project.analyzed_at || project.discovered_at || null
      });
      stats.projects += 1;
    }
  }

  if (tableExists(legacyDb, 'skills')) {
    const skills = legacyDb.prepare('SELECT * FROM skills').all();
    for (const skill of skills) {
      upsertSkill({
        name: skill.name,
        category: skill.category || null,
        proficiency: skill.proficiency || null,
        source: skill.source || 'jarvis',
        evidence_json: skill.evidence || null,
        last_seen_at: skill.updated_at || null
      });
      stats.skills += 1;
    }
  }
}

function importJjuggData(legacyDb, unifiedDb, helpers, stats) {
  const { resolveCompany, upsertApplication, upsertEvent, upsertSkill, appIdMap } = helpers;

  if (tableExists(legacyDb, 'companies')) {
    const companies = legacyDb.prepare('SELECT * FROM companies').all();
    for (const company of companies) {
      const companyId = resolveCompany(company.name, {
        website: company.website || null,
        industry: company.industry || null,
        notes: company.description || null,
        created_at: company.created_at || null,
        updated_at: company.updated_at || null
      });
      if (companyId) stats.companies += 1;
    }
  }

  if (tableExists(legacyDb, 'applications')) {
    const hasDeletedAt = columnExists(legacyDb, 'applications', 'deleted_at');
    const applicationQuery = `
      SELECT a.*, c.name AS company_name, c.website AS company_website, c.industry AS company_industry, c.description AS company_description
      FROM applications a
      LEFT JOIN companies c ON c.id = a.company_id
      ${hasDeletedAt ? 'WHERE a.deleted_at IS NULL' : ''}
    `;
    const applications = legacyDb.prepare(applicationQuery).all();

    for (const application of applications) {
      const fallbackCompanyName = application.company_id ? `Company ${application.company_id}` : 'Unknown Company';
      const companyName = String(application.company_name || fallbackCompanyName).trim();
      const companyId = resolveCompany(companyName, {
        website: application.company_website || null,
        industry: application.company_industry || null,
        notes: application.company_description || null
      });
      if (!companyId) continue;

      const unifiedApplicationId = upsertApplication({
        source: 'jjugg',
        source_record_id: String(application.id),
        company_id: companyId,
        role: application.position || 'Untitled Role',
        status: normalizeStatus(application.stage),
        location: application.location || null,
        remote_type: normalizeRemoteType(null, application.location, application.remote),
        url: null,
        salary_min: application.salary_min || null,
        salary_max: application.salary_max || null,
        applied_at: application.date_applied || application.created_at || null,
        notes: application.notes || null,
        created_at: application.created_at || null,
        updated_at: application.updated_at || null
      });

      if (unifiedApplicationId) {
        appIdMap.jjugg.set(String(application.id), unifiedApplicationId);
        stats.applications += 1;
      }
    }

    if (columnExists(legacyDb, 'applications', 'tech_stack')) {
      const skillRows = legacyDb.prepare('SELECT tech_stack FROM applications').all();
      for (const row of skillRows) {
        const techItems = parseJsonArray(row.tech_stack);
        for (const item of techItems) {
          const name = String(item || '').trim();
          if (!name) continue;
          upsertSkill({
            name,
            category: 'technology',
            proficiency: 'familiar',
            source: 'jjugg',
            evidence_json: null,
            last_seen_at: null
          });
          stats.skills += 1;
        }
      }
    }
  }

  if (tableExists(legacyDb, 'events')) {
    const events = legacyDb.prepare('SELECT * FROM events').all();
    for (const event of events) {
      const mappedApplicationId = event.application_id
        ? appIdMap.jjugg.get(String(event.application_id)) || null
        : null;
      const eventDate = event.event_date || event.created_at;
      if (!eventDate) continue;

      upsertEvent({
        source: 'jjugg',
        source_record_id: String(event.id),
        application_id: mappedApplicationId,
        title: event.title || 'Event',
        event_type: normalizeEventType(event.event_type),
        event_date: eventDate,
        status: event.is_completed ? 'completed' : 'pending',
        notes: event.description || null,
        created_at: event.created_at || null
      });
      stats.events += 1;
    }
  }
}

export function importLegacyData(options = {}) {
  const { reset = false } = options;
  const jarvisDbPath = process.env.JARVIS_DB_PATH || DEFAULT_JARVIS_DB_PATH;
  const jjuggDbPath = process.env.JJUGG_DB_PATH || DEFAULT_JJUGG_DB_PATH;

  const unifiedDb = initDb();
  if (reset) {
    resetUnifiedTables(unifiedDb);
  }

  const appIdMap = {
    jarvis: new Map(),
    jjugg: new Map()
  };

  const resolveCompany = createCompanyResolver(unifiedDb);

  const insertApplication = unifiedDb.prepare(`
    INSERT OR IGNORE INTO applications (
      source, source_record_id, company_id, role, status, location, remote_type, url,
      salary_min, salary_max, applied_at, notes, created_at, updated_at
    ) VALUES (
      @source, @source_record_id, @company_id, @role, @status, @location, @remote_type, @url,
      @salary_min, @salary_max, @applied_at, @notes, COALESCE(@created_at, CURRENT_TIMESTAMP), COALESCE(@updated_at, CURRENT_TIMESTAMP)
    )
  `);
  const selectApplicationId = unifiedDb.prepare(
    'SELECT id FROM applications WHERE source = ? AND source_record_id = ?'
  );

  const insertEvent = unifiedDb.prepare(`
    INSERT OR IGNORE INTO events (
      source, source_record_id, application_id, title, event_type, event_date, status, notes, created_at
    ) VALUES (
      @source, @source_record_id, @application_id, @title, @event_type, @event_date, @status, @notes, COALESCE(@created_at, CURRENT_TIMESTAMP)
    )
  `);
  const insertJob = unifiedDb.prepare(`
    INSERT OR IGNORE INTO jobs (
      source, external_id, title, company_name, location, remote_type, url, match_score, status, collected_at
    ) VALUES (
      @source, @external_id, @title, @company_name, @location, @remote_type, @url, @match_score, @status, COALESCE(@collected_at, CURRENT_TIMESTAMP)
    )
  `);
  const insertProject = unifiedDb.prepare(`
    INSERT OR IGNORE INTO projects (
      source, source_record_id, name, path, score, tier, last_commit_at, analysis_notes, created_at, updated_at
    ) VALUES (
      @source, @source_record_id, @name, @path, @score, @tier, @last_commit_at, @analysis_notes,
      COALESCE(@created_at, CURRENT_TIMESTAMP), COALESCE(@updated_at, CURRENT_TIMESTAMP)
    )
  `);
  const upsertSkill = unifiedDb.prepare(`
    INSERT INTO skills (
      name, category, proficiency, source, evidence_json, last_seen_at
    ) VALUES (
      @name, @category, @proficiency, @source, @evidence_json, COALESCE(@last_seen_at, CURRENT_TIMESTAMP)
    )
    ON CONFLICT(name) DO UPDATE SET
      category = COALESCE(excluded.category, skills.category),
      proficiency = COALESCE(excluded.proficiency, skills.proficiency),
      source = COALESCE(excluded.source, skills.source),
      evidence_json = CASE
        WHEN excluded.evidence_json IS NOT NULL AND excluded.evidence_json != ''
          THEN excluded.evidence_json
        ELSE skills.evidence_json
      END,
      last_seen_at = COALESCE(excluded.last_seen_at, skills.last_seen_at)
  `);

  function upsertApplication(payload) {
    insertApplication.run(payload);
    const row = selectApplicationId.get(payload.source, payload.source_record_id);
    return row ? row.id : null;
  }

  function upsertEvent(payload) {
    insertEvent.run(payload);
  }

  function upsertJob(payload) {
    insertJob.run(payload);
  }

  function upsertProject(payload) {
    insertProject.run(payload);
  }

  function upsertSkillRecord(payload) {
    if (!payload.name) return;
    upsertSkill.run(payload);
  }

  const stats = {
    companies: 0,
    applications: 0,
    events: 0,
    jobs: 0,
    projects: 0,
    skills: 0,
    sources: {
      jarvis: { imported: false, path: jarvisDbPath },
      jjugg: { imported: false, path: jjuggDbPath }
    }
  };

  const helpers = {
    resolveCompany,
    upsertApplication,
    upsertEvent,
    upsertJob,
    upsertProject,
    upsertSkill: upsertSkillRecord,
    appIdMap
  };

  const jarvisDb = openLegacyDb(jarvisDbPath);
  if (jarvisDb) {
    importJarvisData(jarvisDb, unifiedDb, helpers, stats);
    jarvisDb.close();
    stats.sources.jarvis.imported = true;
  }

  const jjuggDb = openLegacyDb(jjuggDbPath);
  if (jjuggDb) {
    importJjuggData(jjuggDb, unifiedDb, helpers, stats);
    jjuggDb.close();
    stats.sources.jjugg.imported = true;
  }

  const dedupedCounts = {
    companies: unifiedDb.prepare('SELECT COUNT(*) AS count FROM companies').get().count,
    applications: unifiedDb.prepare('SELECT COUNT(*) AS count FROM applications').get().count,
    events: unifiedDb.prepare('SELECT COUNT(*) AS count FROM events').get().count,
    jobs: unifiedDb.prepare('SELECT COUNT(*) AS count FROM jobs').get().count,
    projects: unifiedDb.prepare('SELECT COUNT(*) AS count FROM projects').get().count,
    skills: unifiedDb.prepare('SELECT COUNT(*) AS count FROM skills').get().count
  };

  unifiedDb.close();

  return {
    importedRows: stats,
    totalsInUnifiedDb: dedupedCounts
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const reset = process.argv.includes('--reset');
  const result = importLegacyData({ reset });
  console.log('Legacy import complete.');
  console.log(JSON.stringify(result, null, 2));
}
