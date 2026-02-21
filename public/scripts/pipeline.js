import {
    APP_STATUS_ORDER,
    activateNav,
    ageInDays,
    bindGlobalRefresh,
    createStatusSelect,
    fetchJson,
    formatDate,
    initPremiumNavbar,
    isUrlViewed,
    markUrlAsViewed,
    renderInsightList,
    setApplicationStatus,
    startAutoRefresh
} from './shared.js';

const VIEW_MODE_KEY = 'uca_pipeline_view_mode';

const state = {
  viewMode: localStorage.getItem(VIEW_MODE_KEY) || 'pipeline'
};

const refs = {
  status: document.querySelector('#pipeline-status'),
  metrics: document.querySelector('#pipeline-metrics'),
  insights: document.querySelector('#pipeline-insights'),
  board: document.querySelector('#pipeline-board'),
  viewPipelineButton: document.querySelector('#view-pipeline-btn'),
  viewGridButton: document.querySelector('#view-grid-btn')
};

activateNav('pipeline');

function syncViewButtons() {
  refs.viewPipelineButton.classList.toggle('active', state.viewMode === 'pipeline');
  refs.viewGridButton.classList.toggle('active', state.viewMode === 'grid');
}

function renderMetrics(summary, applications) {
  refs.metrics.innerHTML = '';

  const activeApplications = applications.filter((app) =>
    ['lead', 'researching', 'applied', 'interview', 'offer'].includes(app.status)
  ).length;
  const staleLeads = applications.filter((app) => {
    if (!['lead', 'researching'].includes(app.status)) return false;
    const age = ageInDays(app.applied_at || app.updated_at || app.created_at);
    return age != null && age >= 14;
  }).length;

  const cards = [
    ['Total', summary.applications ?? applications.length],
    ['Active', activeApplications],
    ['Stale Leads', staleLeads]
  ];

  for (const [label, value] of cards) {
    const card = document.createElement('div');
    card.className = 'stat-card';
    card.innerHTML = `<span class="stat-label">${label}</span><span class="stat-value">${value}</span>`;
    refs.metrics.appendChild(card);
  }
}

function renderStatus(applications) {
  const pipelineCount = applications.filter((app) =>
    ['lead', 'researching', 'applied', 'interview', 'offer'].includes(app.status)
  ).length;
  refs.status.className = 'hero-subtitle';
  refs.status.textContent =
    `${applications.length} total applications, ${pipelineCount} active. View mode: ${state.viewMode}.`;
}

function renderInsights(applications) {
  const stageCounts = new Map(APP_STATUS_ORDER.map((status) => [status, 0]));
  for (const app of applications) {
    stageCounts.set(app.status, (stageCounts.get(app.status) || 0) + 1);
  }
  const staleLeads = applications.filter((app) => {
    if (!['lead', 'researching'].includes(app.status)) return false;
    const age = ageInDays(app.applied_at || app.updated_at || app.created_at);
    return age != null && age >= 14;
  }).length;
  const applied = stageCounts.get('applied') || 0;
  const interviews = stageCounts.get('interview') || 0;
  const conversion = applied === 0 ? 0 : Math.round((interviews / applied) * 100);

  const insights = [
    {
      title: 'Lead Queue Pressure',
      detail: `${(stageCounts.get('lead') || 0) + (stageCounts.get('researching') || 0)} records are pre-application.`,
      tone: staleLeads > 0 ? 'warn' : 'neutral',
      tag: `${staleLeads} stale`
    },
    {
      title: 'Interview Conversion',
      detail: `${interviews} interview-stage roles from ${applied} applied roles.`,
      tone: interviews > 0 ? 'good' : 'neutral',
      tag: `${conversion}% conversion`
    },
    {
      title: 'Resolution Throughput',
      detail: `${(stageCounts.get('offer') || 0) + (stageCounts.get('rejected') || 0) + (stageCounts.get('withdrawn') || 0)} opportunities have final outcomes.`,
      tone: 'accent',
      tag: 'outcomes tracked'
    },
    {
      title: 'Workflow Recommendation',
      detail:
        staleLeads > 0
          ? 'Prioritize stale lead updates before adding new opportunities.'
          : 'Current flow is healthy. Continue moving best-fit opportunities into applied.',
      tone: staleLeads > 0 ? 'warn' : 'good',
      tag: staleLeads > 0 ? 'triage now' : 'on track'
    }
  ];

  renderInsightList(refs.insights, insights);
}

function renderPipelineColumns(applications) {
  refs.board.className = 'pipeline-board';
  refs.board.innerHTML = '';
  const grouped = new Map(APP_STATUS_ORDER.map((status) => [status, []]));

  for (const app of applications) {
    if (!grouped.has(app.status)) grouped.set(app.status, []);
    grouped.get(app.status).push(app);
  }

  for (const status of APP_STATUS_ORDER) {
    const column = document.createElement('section');
    column.className = 'stage-column';
    const apps = grouped.get(status) || [];

    const header = document.createElement('div');
    header.className = 'stage-header';
    header.innerHTML = `<span>${status}</span><span class="count-badge">${apps.length}</span>`;
    column.appendChild(header);

    if (!apps.length) {
      const blank = document.createElement('div');
      blank.className = 'empty-state';
      blank.textContent = 'No records';
      column.appendChild(blank);
      refs.board.appendChild(column);
      continue;
    }

    for (const app of apps.slice(0, 40)) {
      const card = document.createElement('article');
      card.className = 'app-card';
      const appUrl = app?.url ? String(app.url) : '';
      const viewed = appUrl ? isUrlViewed(appUrl) : false;
      card.classList.toggle('viewed', viewed);
      card.innerHTML = `
        <p class="app-role">${app.role}</p>
        <p class="app-company">${app.company_name}</p>
        <p class="item-meta">${formatDate(app.applied_at || app.created_at)} - ${app.source || '-'}</p>
      `;

      const controls = document.createElement('div');
      controls.className = 'app-controls';
      const select = createStatusSelect(app.status, APP_STATUS_ORDER, async (nextStatus) => {
        try {
          await setApplicationStatus(app.id, nextStatus);
          await refresh();
        } catch (error) {
          alert(`Could not update application: ${error.message}`);
        }
      });
      controls.appendChild(select);

      if (app.url) {
        const link = document.createElement('a');
        link.className = 'text-link';
        link.href = app.url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'Open';

        if (viewed) link.classList.add('viewed');
        const markViewed = () => {
          if (!appUrl) return;
          markUrlAsViewed(appUrl);
          card.classList.add('viewed');
          link.classList.add('viewed');
        };
        link.addEventListener('mousedown', (e) => {
          if (e.button === 0 || e.button === 1) markViewed();
        });
        link.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') markViewed();
        });
        controls.appendChild(link);
      }

      card.appendChild(controls);
      column.appendChild(card);
    }
    refs.board.appendChild(column);
  }
}

function renderGridTable(applications) {
  refs.board.className = '';
  refs.board.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'app-grid-wrap';

  const table = document.createElement('div');
  table.className = 'app-grid-table';

  const header = document.createElement('div');
  header.className = 'app-grid-header';
  header.innerHTML = `
    <span>Company</span>
    <span>Role</span>
    <span>Stage</span>
    <span>Applied</span>
    <span>Source</span>
    <span>Link</span>
  `;
  table.appendChild(header);

  if (!applications.length) {
    const row = document.createElement('div');
    row.className = 'app-grid-row';
    row.innerHTML = '<span class="empty-state">No applications found.</span>';
    table.appendChild(row);
    wrap.appendChild(table);
    refs.board.appendChild(wrap);
    return;
  }

  for (const app of applications.slice(0, 360)) {
    const row = document.createElement('div');
    row.className = 'app-grid-row';

    const appUrl = app?.url ? String(app.url) : '';
    const viewed = appUrl ? isUrlViewed(appUrl) : false;
    row.classList.toggle('viewed', viewed);

    const company = document.createElement('span');
    company.textContent = app.company_name;

    const role = document.createElement('span');
    role.textContent = app.role;

    const stageCell = document.createElement('span');
    const select = createStatusSelect(app.status, APP_STATUS_ORDER, async (nextStatus) => {
      try {
        await setApplicationStatus(app.id, nextStatus);
        await refresh();
      } catch (error) {
        alert(`Could not update application: ${error.message}`);
      }
    });
    stageCell.appendChild(select);

    const applied = document.createElement('span');
    applied.textContent = formatDate(app.applied_at || app.created_at);

    const source = document.createElement('span');
    source.textContent = app.source || '-';

    const linkCell = document.createElement('span');
    if (app.url) {
      const link = document.createElement('a');
      link.href = app.url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = 'Open';

      if (viewed) link.classList.add('viewed');
      const markViewed = () => {
        if (!appUrl) return;
        markUrlAsViewed(appUrl);
        row.classList.add('viewed');
        link.classList.add('viewed');
      };
      link.addEventListener('mousedown', (e) => {
        if (e.button === 0 || e.button === 1) markViewed();
      });
      link.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') markViewed();
      });
      linkCell.appendChild(link);
    } else {
      linkCell.textContent = '-';
    }

    row.append(company, role, stageCell, applied, source, linkCell);
    table.appendChild(row);
  }

  wrap.appendChild(table);
  refs.board.appendChild(wrap);
}

function renderBoard(applications) {
  if (state.viewMode === 'grid') {
    renderGridTable(applications);
    return;
  }
  renderPipelineColumns(applications);
}

async function refresh() {
  try {
    const [summary, applications] = await Promise.all([
      fetchJson('/api/summary'),
      fetchJson('/api/applications?limit=460')
    ]);

    renderStatus(applications);
    renderMetrics(summary, applications);
    renderInsights(applications);
    syncViewButtons();
    renderBoard(applications);
  } catch (error) {
    refs.status.className = 'hero-subtitle status-danger';
    refs.status.textContent = `Pipeline refresh failed: ${error.message}`;
  }
}

refs.viewPipelineButton.addEventListener('click', async () => {
  state.viewMode = 'pipeline';
  localStorage.setItem(VIEW_MODE_KEY, state.viewMode);
  syncViewButtons();
  await refresh();
});

refs.viewGridButton.addEventListener('click', async () => {
  state.viewMode = 'grid';
  localStorage.setItem(VIEW_MODE_KEY, state.viewMode);
  syncViewButtons();
  await refresh();
});

bindGlobalRefresh(refresh);
refresh();
startAutoRefresh(refresh, 15000);

initPremiumNavbar();
