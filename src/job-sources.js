import { createHash } from 'node:crypto';

const FETCH_TIMEOUT_MS = 16000;
const DEFAULT_MAX_PER_SOURCE = 2000; // Increased to fetch more jobs
const MIN_MATCH_SCORE = 45; // Only persist jobs scoring 45+
const DELAY_BETWEEN_SOURCES_MS = 3000; // 3 second delay between API calls
const MAX_RETRIES = 2;
const BACKOFF_BASE_MS = 2000; // Start with 2 second backoff
const POSITIVE_TITLE_HINTS = [
  'software',
  'engineer',
  'developer',
  'full stack',
  'fullstack',
  'frontend',
  'backend',
  'typescript',
  'javascript',
  'node',
  'react',
  'python',
  'api',
  'platform',
  'web developer',
  'programmer',
  'coding',
  'devops',
  'cloud',
  'data engineer',
  'machine learning',
  'ai',
  'architect',
  'technical lead',
  'tech lead'
];
const NEGATIVE_TITLE_HINTS = [
  'sales',
  'account executive',
  'customer success',
  'recruiter',
  'hr ',
  'human resources',
  'marketing',
  'finance',
  'accountant',
  'legal',
  'paralegal',
  'administrator',
  'data entry',
  'call center',
  'support specialist',
  'qa tester',
  'manual tester'
];
const TOKEN_STOPWORDS = new Set([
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
  'its'
]);

function clipText(value, max = 280) {
  const text = String(value ?? '').trim();
  if (!text) return null;
  return text.length <= max ? text : text.slice(0, max);
}

function toIsoDate(value) {
  if (!value) return new Date().toISOString();
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return new Date().toISOString();
  return date.toISOString();
}

function makeExternalId(source, ...parts) {
  const seed = [source, ...parts].map((part) => String(part || '')).join('|');
  return createHash('sha1').update(seed).digest('hex').slice(0, 24);
}

function tokenizeText(...parts) {
  const text = parts
    .map((part) => String(part || '').toLowerCase())
    .join(' ')
    .replace(/[^a-z0-9+#.]+/g, ' ')
    .trim();
  if (!text) return [];
  return text
    .split(/\s+/g)
    .filter((token) => token.length >= 2 && !TOKEN_STOPWORDS.has(token));
}

function normalizeRemoteType(location, remoteFlag = null) {
  if (remoteFlag === true) return 'remote';
  const text = String(location || '').toLowerCase();
  if (text.includes('remote')) return 'remote';
  if (text.includes('hybrid')) return 'hybrid';
  if (
    text.includes('onsite') ||
    text.includes('on-site') ||
    text.includes('on site') ||
    text.includes('in office')
  ) {
    return 'onsite';
  }
  return 'unknown';
}

function buildKeywordProfile(db) {
  const keywordWeights = new Map();
  const skillRows = db
    .prepare(
      `
      SELECT name
      FROM skills
      ORDER BY datetime(last_seen_at) DESC
      LIMIT 120
    `
    )
    .all();
  for (const row of skillRows) {
    for (const token of tokenizeText(row.name)) {
      keywordWeights.set(token, (keywordWeights.get(token) || 0) + 1.2);
    }
  }

  const roleRows = db
    .prepare(
      `
      SELECT role, COUNT(*) AS count
      FROM applications
      GROUP BY role
      ORDER BY count DESC
      LIMIT 120
    `
    )
    .all();
  for (const row of roleRows) {
    const roleWeight = Math.min(2.8, 0.4 + Number(row.count || 0) * 0.15);
    for (const token of tokenizeText(row.role)) {
      keywordWeights.set(token, (keywordWeights.get(token) || 0) + roleWeight);
    }
  }

  return keywordWeights;
}

function scoreJob({ title, tags, location, remoteType }, keywordProfile) {
  const titleText = String(title || '').toLowerCase();
  let score = 42;

  // Positive keyword matching with higher weights
  let positiveMatches = 0;
  for (const hint of POSITIVE_TITLE_HINTS) {
    if (titleText.includes(hint)) {
      score += 3.5;
      positiveMatches++;
    }
  }

  // Bonus for multiple positive matches (indicates good fit)
  if (positiveMatches >= 3) score += 5;
  if (positiveMatches >= 5) score += 3;

  // Negative keyword matching with stronger penalties
  for (const hint of NEGATIVE_TITLE_HINTS) {
    if (titleText.includes(hint)) score -= 8;
  }

  // Remote type preferences
  if (remoteType === 'remote') score += 6;
  if (remoteType === 'hybrid') score += 2;

  // Location preferences
  const locationText = String(location || '').toLowerCase();
  if (locationText.includes('united states') || locationText.includes('usa') || locationText.includes('us')) {
    score += 2;
  }
  if (locationText.includes('worldwide') || locationText.includes('anywhere')) {
    score += 1.5;
  }

  // Seniority level detection
  const seniorityIndicators = {
    senior: ['senior', 'sr.', 'lead', 'principal', 'staff'],
    mid: ['mid-level', 'intermediate', 'ii', 'iii'],
    junior: ['junior', 'jr.', 'entry', 'associate', 'graduate', 'intern']
  };

  // Assume preference for mid-to-senior roles
  if (seniorityIndicators.senior.some(word => titleText.includes(word))) {
    score += 4;
  } else if (seniorityIndicators.mid.some(word => titleText.includes(word))) {
    score += 2;
  } else if (seniorityIndicators.junior.some(word => titleText.includes(word))) {
    score -= 3; // Slightly penalize junior roles
  }

  // Keyword profile matching with improved weighting
  const tokens = new Set(tokenizeText(title, tags));
  let keywordBoost = 0;
  let matchingSkills = 0;

  for (const token of tokens) {
    const weight = keywordProfile.get(token) || 0;
    if (weight > 0) {
      keywordBoost += weight;
      matchingSkills++;
    }
  }

  // Apply keyword boost with scaling
  score += Math.min(38, keywordBoost * 1.6);

  // Bonus for matching many of your skills
  if (matchingSkills >= 5) score += 4;
  if (matchingSkills >= 8) score += 3;

  // Normalize and clamp score
  if (!Number.isFinite(score)) return 50;
  if (score < 0) return 0;
  if (score > 100) return 100;
  return Math.round(score * 10) / 10;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWithTimeout(url, options = {}, retryCount = 0) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'UnifiedCareerOS/1.0 (+job-ingest; respectful-crawler)',
        ...(options.headers || {})
      }
    });

    // Handle rate limiting with exponential backoff
    if (response.status === 429) {
      clearTimeout(timer);
      if (retryCount < MAX_RETRIES) {
        const backoffMs = BACKOFF_BASE_MS * Math.pow(2, retryCount);
        const jitter = Math.random() * 1000; // Add randomness to avoid thundering herd
        await sleep(backoffMs + jitter);
        return fetchWithTimeout(url, options, retryCount + 1);
      }
      throw new Error(`Rate limited (429) after ${MAX_RETRIES} retries for ${url}`);
    }

    // Handle server errors with retry
    if (response.status >= 500 && response.status < 600 && retryCount < MAX_RETRIES) {
      clearTimeout(timer);
      const backoffMs = BACKOFF_BASE_MS * Math.pow(2, retryCount);
      await sleep(backoffMs);
      return fetchWithTimeout(url, options, retryCount + 1);
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} for ${url}`);
    }
    return response;
  } catch (error) {
    clearTimeout(timer);
    if (error.name === 'AbortError') {
      throw new Error(`Request timeout after ${FETCH_TIMEOUT_MS}ms for ${url}`);
    }
    throw error;
  }
}

async function fetchRemotiveJobs(keywordProfile, maxPerSource) {
  const response = await fetchWithTimeout('https://remotive.com/api/remote-jobs');
  const payload = await response.json();
  const rows = Array.isArray(payload?.jobs) ? payload.jobs : [];
  return rows.slice(0, maxPerSource).map((row) => {
    const title = clipText(row.title, 260) || 'Untitled Role';
    const companyName = clipText(row.company_name, 220) || 'Unknown Company';
    const location = clipText(row.candidate_required_location, 180);
    const remoteType = normalizeRemoteType(location, true);
    const url = clipText(row.url, 800);
    const tags = Array.isArray(row.tags) ? row.tags.join(' ') : '';
    return {
      source: 'remotive',
      external_id: clipText(String(row.id || makeExternalId('remotive', url, title, companyName)), 120),
      title,
      company_name: companyName,
      location,
      remote_type: remoteType,
      url,
      match_score: scoreJob({ title, tags, location, remoteType }, keywordProfile),
      collected_at: toIsoDate(row.publication_date || row.publicationDate || null)
    };
  });
}

async function fetchArbeitnowJobs(keywordProfile, maxPerSource) {
  const jobs = [];
  let page = 1;
  const maxPages = 4;
  while (page <= maxPages && jobs.length < maxPerSource) {
    const response = await fetchWithTimeout(
      `https://www.arbeitnow.com/api/job-board-api?page=${page}`
    );
    const payload = await response.json();
    const rows = Array.isArray(payload?.data) ? payload.data : [];
    if (!rows.length) break;

    for (const row of rows) {
      if (jobs.length >= maxPerSource) break;
      const title = clipText(row.title, 260) || 'Untitled Role';
      const companyName = clipText(row.company_name, 220) || 'Unknown Company';
      const location = clipText(row.location, 180);
      const remoteType = normalizeRemoteType(location, Boolean(row.remote));
      const url = clipText(row.url, 800);
      const tags = Array.isArray(row.tags) ? row.tags.join(' ') : '';
      jobs.push({
        source: 'arbeitnow',
        external_id: clipText(
          String(row.slug || makeExternalId('arbeitnow', url, title, companyName)),
          120
        ),
        title,
        company_name: companyName,
        location,
        remote_type: remoteType,
        url,
        match_score: scoreJob({ title, tags, location, remoteType }, keywordProfile),
        collected_at: toIsoDate(row.created_at || row.createdAt || null)
      });
    }

    const nextLink = String(payload?.links?.next || '').trim();
    if (!nextLink) break;
    page += 1;
  }
  return jobs;
}

function decodeXmlEntities(input) {
  return String(input || '')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'");
}

function extractTag(block, tag) {
  const regex = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(regex);
  return match ? decodeXmlEntities(match[1].trim()) : '';
}

async function fetchWeWorkRemotelyJobs(keywordProfile, maxPerSource) {
  const response = await fetchWithTimeout('https://weworkremotely.com/remote-jobs.rss');
  const xml = await response.text();
  const blocks = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];

  const rows = [];
  for (const block of blocks) {
    if (rows.length >= maxPerSource) break;
    const rawTitle = extractTag(block, 'title');
    const link = clipText(extractTag(block, 'link'), 800);
    const pubDate = extractTag(block, 'pubDate');
    const cleanedTitle = rawTitle.replace(/\s+/g, ' ').trim();
    let companyName = 'Unknown Company';
    let title = cleanedTitle || 'Untitled Role';
    if (cleanedTitle.includes(':')) {
      const parts = cleanedTitle.split(':');
      companyName = clipText(parts.shift(), 220) || companyName;
      title = clipText(parts.join(':').trim(), 260) || title;
    } else {
      title = clipText(title, 260) || title;
    }

    rows.push({
      source: 'weworkremotely',
      external_id: clipText(makeExternalId('weworkremotely', link, title, companyName), 120),
      title,
      company_name: companyName,
      location: 'Remote',
      remote_type: 'remote',
      url: link,
      match_score: scoreJob({ title, tags: '', location: 'Remote', remoteType: 'remote' }, keywordProfile),
      collected_at: toIsoDate(pubDate || null)
    });
  }

  return rows;
}

async function fetchRemoteOKJobs(keywordProfile, maxPerSource) {
  const response = await fetchWithTimeout('https://remoteok.com/api');
  const payload = await response.json();
  const rows = Array.isArray(payload) ? payload : [];

  const jobs = [];
  for (const row of rows) {
    if (jobs.length >= maxPerSource) break;
    // RemoteOK API returns a "legal" notice as first item
    if (!row.id || row.id === 'legal') continue;

    const title = clipText(row.position, 260) || 'Untitled Role';
    const companyName = clipText(row.company, 220) || 'Unknown Company';
    const location = clipText(row.location || 'Remote', 180);
    const remoteType = 'remote'; // RemoteOK is remote-only
    const url = row.url ? clipText(row.url, 800) : `https://remoteok.com/remote-jobs/${row.id}`;
    const tags = Array.isArray(row.tags) ? row.tags.join(' ') : '';

    jobs.push({
      source: 'remoteok',
      external_id: clipText(String(row.id || makeExternalId('remoteok', url, title, companyName)), 120),
      title,
      company_name: companyName,
      location,
      remote_type: remoteType,
      url,
      match_score: scoreJob({ title, tags, location, remoteType }, keywordProfile),
      collected_at: toIsoDate(row.date || row.epoch ? new Date(row.epoch * 1000).toISOString() : null)
    });
  }

  return jobs;
}

async function fetchHimalayasJobs(keywordProfile, maxPerSource) {
  const response = await fetchWithTimeout('https://himalayas.app/jobs/api');
  const payload = await response.json();
  const rows = Array.isArray(payload?.jobs) ? payload.jobs : [];

  const jobs = [];
  for (const row of rows) {
    if (jobs.length >= maxPerSource) break;

    const title = clipText(row.title, 260) || 'Untitled Role';
    const companyName = clipText(row.company?.name || row.companyName, 220) || 'Unknown Company';
    const location = clipText(row.location, 180);
    const remoteType = normalizeRemoteType(location, row.remote);
    const url = clipText(row.url || `https://himalayas.app/jobs/${row.id}`, 800);
    const tags = [row.category, row.role].filter(Boolean).join(' ');

    jobs.push({
      source: 'himalayas',
      external_id: clipText(String(row.id || makeExternalId('himalayas', url, title, companyName)), 120),
      title,
      company_name: companyName,
      location: location || 'Remote',
      remote_type: remoteType,
      url,
      match_score: scoreJob({ title, tags, location, remoteType }, keywordProfile),
      collected_at: toIsoDate(row.postedAt || row.publishedAt || null)
    });
  }

  return jobs;
}

async function fetchJustRemoteJobs(keywordProfile, maxPerSource) {
  const response = await fetchWithTimeout('https://justremote.co/api/jobs');
  const payload = await response.json();
  const rows = Array.isArray(payload?.data) ? payload.data : [];

  const jobs = [];
  for (const row of rows) {
    if (jobs.length >= maxPerSource) break;

    const title = clipText(row.title, 260) || 'Untitled Role';
    const companyName = clipText(row.company?.name || row.companyName, 220) || 'Unknown Company';
    const location = clipText(row.location || row.region, 180);
    const remoteType = 'remote'; // JustRemote is remote-only
    const url = clipText(row.url || row.apply_url, 800);
    const tags = Array.isArray(row.categories) ? row.categories.join(' ') : '';

    jobs.push({
      source: 'justremote',
      external_id: clipText(String(row.id || makeExternalId('justremote', url, title, companyName)), 120),
      title,
      company_name: companyName,
      location: location || 'Remote',
      remote_type: remoteType,
      url,
      match_score: scoreJob({ title, tags, location, remoteType }, keywordProfile),
      collected_at: toIsoDate(row.published_at || row.created_at || null)
    });
  }

  return jobs;
}

function validateIngestRow(row) {
  if (!row) return false;
  if (!clipText(row.source, 80)) return false;
  if (!clipText(row.external_id, 120)) return false;
  if (!clipText(row.title, 260)) return false;
  if (!clipText(row.company_name, 220)) return false;
  if (!['remote', 'hybrid', 'onsite', 'unknown'].includes(String(row.remote_type || 'unknown'))) {
    return false;
  }
  return true;
}

function dedupeRows(rows) {
  const seen = new Set();
  const deduped = [];
  for (const row of rows) {
    const key = `${row.source}|${row.external_id}|${row.title}|${row.company_name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(row);
  }
  return deduped;
}

export async function ingestExternalJobSources(db, options = {}) {
  const maxPerSource = Number.isFinite(options.maxPerSource)
    ? Math.max(20, Number(options.maxPerSource))
    : DEFAULT_MAX_PER_SOURCE;
  const keywordProfile = buildKeywordProfile(db);
  const sourceResults = [];
  const allRows = [];

  const adapters = [
    { source: 'remotive', fn: fetchRemotiveJobs },
    { source: 'arbeitnow', fn: fetchArbeitnowJobs },
    { source: 'weworkremotely', fn: fetchWeWorkRemotelyJobs },
    { source: 'remoteok', fn: fetchRemoteOKJobs },
    { source: 'himalayas', fn: fetchHimalayasJobs },
    { source: 'justremote', fn: fetchJustRemoteJobs }
  ];

  for (let i = 0; i < adapters.length; i++) {
    const adapter = adapters[i];
    
    // Add respectful delay between sources (skip first iteration)
    if (i > 0) {
      await sleep(DELAY_BETWEEN_SOURCES_MS);
    }
    
    try {
      const rows = await adapter.fn(keywordProfile, maxPerSource);
      const validRows = rows.filter(validateIngestRow).filter(row => row.match_score >= MIN_MATCH_SCORE);
      sourceResults.push({
        source: adapter.source,
        fetched: rows.length,
        accepted: validRows.length,
        error: null
      });
      allRows.push(...validRows);
    } catch (error) {
      // Log error but continue with other sources
      sourceResults.push({
        source: adapter.source,
        fetched: 0,
        accepted: 0,
        error: String(error?.message || error || 'unknown error')
      });
    }
  }

  const rowsToPersist = dedupeRows(allRows);
  const upsertJob = db.prepare(`
    INSERT INTO jobs (
      source, external_id, title, company_name, location, remote_type, url, match_score, status, collected_at
    ) VALUES (
      @source, @external_id, @title, @company_name, @location, @remote_type, @url, @match_score, 'new', @collected_at
    )
    ON CONFLICT(source, external_id, title, company_name) DO UPDATE SET
      location = COALESCE(excluded.location, jobs.location),
      remote_type = COALESCE(excluded.remote_type, jobs.remote_type),
      url = COALESCE(excluded.url, jobs.url),
      match_score = COALESCE(excluded.match_score, jobs.match_score),
      collected_at = CASE
        WHEN datetime(excluded.collected_at) > datetime(COALESCE(jobs.collected_at, '1970-01-01'))
          THEN excluded.collected_at
        ELSE jobs.collected_at
      END
  `);

  const persistMany = db.transaction((rows) => {
    let persisted = 0;
    for (const row of rows) {
      upsertJob.run({
        source: row.source,
        external_id: row.external_id,
        title: row.title,
        company_name: row.company_name,
        location: row.location || null,
        remote_type: row.remote_type || 'unknown',
        url: row.url || null,
        match_score: row.match_score ?? null,
        collected_at: row.collected_at || new Date().toISOString()
      });
      persisted += 1;
    }
    return { persisted };
  });

  const { persisted } = persistMany(rowsToPersist);
  return {
    ok: true,
    maxPerSource,
    fetchedTotal: allRows.length,
    persisted,
    sourceResults
  };
}
