import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { importLegacyData } from './import-legacy.js';
import { ingestExternalJobSources } from './job-sources.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = dirname(SRC_DIR);
const WORKSPACE_ROOT = dirname(APP_ROOT);
const JARVIS_ROOT = join(WORKSPACE_ROOT, 'jarvis');
const JJUGG_ROOT = join(WORKSPACE_ROOT, 'portfolio', 'jjugg');

const OUTPUT_LIMIT = 12000;

let activeRun = null;

const PIPELINES = {
  quick: [
    {
      name: 'Import latest data into unified DB',
      type: 'function',
      handler: async () => importLegacyData({ reset: false })
    },
    {
      name: 'Ingest external job sources',
      type: 'function',
      handler: async (db) => ingestExternalJobSources(db) // Uses default 2000 per source
    }
  ],
  full: [
    {
      name: 'Jarvis project discovery sync',
      type: 'command',
      command: 'node src/sync.js --projects-only',
      cwd: JARVIS_ROOT,
      timeoutMs: 3 * 60 * 1000,
      requiredPath: JARVIS_ROOT
    },
    {
      name: 'Jarvis analysis refresh',
      type: 'command',
      command: 'node src/analyze.js',
      cwd: JARVIS_ROOT,
      timeoutMs: 3 * 60 * 1000,
      requiredPath: JARVIS_ROOT
    },
    {
      name: 'Jarvis job scan',
      type: 'command',
      command: 'node src/integrations/jobs.js',
      cwd: JARVIS_ROOT,
      timeoutMs: 10 * 60 * 1000,
      requiredPath: JARVIS_ROOT
    },
    {
      name: 'JJUGG email ingest (one pass)',
      type: 'command',
      command: 'npm run email:ingest:once',
      cwd: JJUGG_ROOT,
      timeoutMs: 6 * 60 * 1000,
      requiredPath: JJUGG_ROOT,
      optional: true
    },
    {
      name: 'Import latest data into unified DB',
      type: 'function',
      handler: async () => importLegacyData({ reset: false })
    },
    {
      name: 'Ingest external job sources',
      type: 'function',
      handler: async (db) => ingestExternalJobSources(db) // Uses default 2000 per source
    }
  ]
};

function clipOutput(text) {
  if (!text) return '';
  return text.length <= OUTPUT_LIMIT ? text : text.slice(-OUTPUT_LIMIT);
}

function runCommand({ command, cwd, timeoutMs }) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, {
      cwd,
      shell: true,
      windowsHide: true
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    child.stdout.on('data', (chunk) => {
      stdout = clipOutput(stdout + String(chunk));
    });

    child.stderr.on('data', (chunk) => {
      stderr = clipOutput(stderr + String(chunk));
    });

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
    }, timeoutMs ?? 5 * 60 * 1000);

    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) {
        reject(new Error(`Step timed out after ${Math.round((timeoutMs ?? 0) / 1000)}s`));
        return;
      }

      if (code === 0) {
        resolve({ stdout: clipOutput(stdout), stderr: clipOutput(stderr), exitCode: code });
        return;
      }

      const combined = clipOutput(`${stderr}\n${stdout}`.trim());
      reject(new Error(`Command failed with exit code ${code}. ${combined}`));
    });
  });
}

function summarizeResult(result) {
  if (!result) return '';
  if (typeof result === 'string') return clipOutput(result);
  try {
    return clipOutput(JSON.stringify(result, null, 2));
  } catch {
    return clipOutput(String(result));
  }
}

function getStepsForProfile(profile) {
  return PIPELINES[profile] || PIPELINES.full;
}

async function executeRun(db, runId, profile) {
  const steps = getStepsForProfile(profile);
  const insertStep = db.prepare(`
    INSERT INTO automation_run_steps (run_id, step_name, status, started_at)
    VALUES (?, ?, 'running', CURRENT_TIMESTAMP)
  `);
  const finishStep = db.prepare(`
    UPDATE automation_run_steps
    SET status = ?, completed_at = CURRENT_TIMESTAMP, output = ?
    WHERE id = ?
  `);
  const finishRun = db.prepare(`
    UPDATE automation_runs
    SET status = ?, completed_at = CURRENT_TIMESTAMP, summary_json = ?, error = ?
    WHERE id = ?
  `);

  const summary = {
    profile,
    completedSteps: 0,
    failedSteps: 0,
    skippedSteps: 0
  };

  for (const step of steps) {
    const stepId = insertStep.run(runId, step.name).lastInsertRowid;

    if (step.requiredPath && !existsSync(step.requiredPath)) {
      finishStep.run('skipped', `Skipped: missing path ${step.requiredPath}`, stepId);
      summary.skippedSteps += 1;
      continue;
    }

    try {
      let result;
      if (step.type === 'command') {
        result = await runCommand({
          command: step.command,
          cwd: step.cwd,
          timeoutMs: step.timeoutMs
        });
      } else {
        result = await step.handler(db);
      }

      finishStep.run('completed', summarizeResult(result), stepId);
      summary.completedSteps += 1;
    } catch (error) {
      if (step.optional) {
        finishStep.run('skipped', `Optional step failed: ${error.message}`, stepId);
        summary.skippedSteps += 1;
        continue;
      }

      finishStep.run('failed', error.message, stepId);
      summary.failedSteps += 1;
      finishRun.run('failed', JSON.stringify(summary), error.message, runId);
      return;
    }
  }

  finishRun.run('completed', JSON.stringify(summary), null, runId);
}

function getRunProgress(db, runId, profile) {
  const safeRunId = Number(runId);
  if (!Number.isFinite(safeRunId)) return null;

  const steps = db
    .prepare(
      `
      SELECT step_name, status
      FROM automation_run_steps
      WHERE run_id = ?
      ORDER BY id ASC
    `
    )
    .all(safeRunId);
  const pipelineSteps = getStepsForProfile(profile);
  const totalSteps = pipelineSteps.length;
  const completedSteps = steps.filter((step) => step.status === 'completed').length;
  const failedSteps = steps.filter((step) => step.status === 'failed').length;
  const skippedSteps = steps.filter((step) => step.status === 'skipped').length;
  const runningStep = steps.find((step) => step.status === 'running') || null;

  return {
    runId: safeRunId,
    totalSteps,
    completedSteps,
    failedSteps,
    skippedSteps,
    currentStepIndex: completedSteps + failedSteps + skippedSteps + (runningStep ? 1 : 0),
    currentStepName: runningStep?.step_name || null
  };
}

export function triggerAutomationRun(db, profile = 'full', metadata = {}) {
  if (activeRun) {
    throw new Error(`Automation already running (run ${activeRun.id})`);
  }

  const selectedProfile = PIPELINES[profile] ? profile : 'full';
  const insertRun = db.prepare(`
    INSERT INTO automation_runs (profile, status, started_at, summary_json)
    VALUES (?, 'running', CURRENT_TIMESTAMP, ?)
  `);
  const runId = insertRun.run(selectedProfile, JSON.stringify(metadata || {})).lastInsertRowid;

  activeRun = {
    id: Number(runId),
    profile: selectedProfile,
    startedAt: new Date().toISOString()
  };

  executeRun(db, Number(runId), selectedProfile)
    .catch(() => {
      // Failures are persisted in DB, so no extra handling needed here.
    })
    .finally(() => {
      activeRun = null;
    });

  return activeRun;
}

export function getAutomationStatus(db) {
  const latest = db.prepare(`
    SELECT id, profile, status, started_at, completed_at, summary_json, error
    FROM automation_runs
    ORDER BY id DESC
    LIMIT 1
  `).get();

  let activeProgress = null;
  if (activeRun) {
    activeProgress = getRunProgress(db, activeRun.id, activeRun.profile);
  } else if (latest && latest.status === 'running') {
    activeProgress = getRunProgress(db, latest.id, latest.profile);
  }

  return {
    running: Boolean(activeRun),
    activeRun,
    latestRun: latest || null,
    activeProgress
  };
}

export function getAutomationHistory(db, limit = 10) {
  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(limit, 50)) : 10;
  const runs = db.prepare(`
    SELECT id, profile, status, started_at, completed_at, summary_json, error
    FROM automation_runs
    ORDER BY id DESC
    LIMIT ?
  `).all(safeLimit);

  const selectSteps = db.prepare(`
    SELECT run_id, step_name, status, started_at, completed_at, output
    FROM automation_run_steps
    WHERE run_id = ?
    ORDER BY id ASC
  `);

  return runs.map((run) => ({
    ...run,
    steps: selectSteps.all(run.id)
  }));
}

export function getAutomationRun(db, runId) {
  const safeRunId = Number(runId);
  if (!Number.isFinite(safeRunId)) return null;

  const run = db.prepare(`
    SELECT id, profile, status, started_at, completed_at, summary_json, error
    FROM automation_runs
    WHERE id = ?
    LIMIT 1
  `).get(safeRunId);

  if (!run) return null;

  const steps = db.prepare(`
    SELECT id, run_id, step_name, status, started_at, completed_at, output
    FROM automation_run_steps
    WHERE run_id = ?
    ORDER BY id ASC
  `).all(safeRunId);

  return {
    ...run,
    steps
  };
}
