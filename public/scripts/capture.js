import {
    activateNav,
    bindGlobalRefresh,
    createApplicationFromDraft,
    emptyState,
    fetchJson,
    formatDateTime,
    initPremiumNavbar,
    renderInsightList,
    startAutoRefresh
} from './shared.js';

const state = {
  selectedFormKey: null
};

const refs = {
  status: document.querySelector('#capture-status'),
  metrics: document.querySelector('#capture-metrics'),
  insights: document.querySelector('#capture-insights'),
  drafts: document.querySelector('#capture-drafts'),
  selected: document.querySelector('#capture-selected')
};

activateNav('capture');

function renderStatus(drafts, events) {
  const createdEvents = events.filter((event) => event.eventType === 'application_created').length;
  refs.status.className = 'hero-subtitle';
  refs.status.textContent = `${drafts.length} drafts pending. ${createdEvents} drafts already converted to applications.`;
}

function renderMetrics(drafts, events) {
  refs.metrics.innerHTML = '';

  const createdEvents = events.filter((event) => event.eventType === 'application_created').length;
  const uniqueHosts = new Set(drafts.map((draft) => draft.sourceHost).filter(Boolean)).size;
  const avgFields =
    drafts.length === 0
      ? 0
      : Math.round(drafts.reduce((sum, draft) => sum + Number(draft.fieldCount || 0), 0) / drafts.length);

  const cards = [
    ['Drafts', drafts.length],
    ['Unique Hosts', uniqueHosts],
    ['Apps Created', createdEvents],
    ['Avg Fields', avgFields]
  ];

  for (const [label, value] of cards) {
    const card = document.createElement('div');
    card.className = 'stat-card';
    card.innerHTML = `<span class="stat-label">${label}</span><span class="stat-value">${value}</span>`;
    refs.metrics.appendChild(card);
  }
}

function renderInsights(drafts, events) {
  const createdEvents = events.filter((event) => event.eventType === 'application_created').length;
  const submittedEvents = events.filter((event) => event.eventType === 'form_submitted').length;
  const avgFields = drafts.length
    ? Math.round(drafts.reduce((sum, draft) => sum + Number(draft.fieldCount || 0), 0) / drafts.length)
    : 0;
  const conversionRate = submittedEvents === 0 ? 0 : Math.round((createdEvents / submittedEvents) * 100);
  const uniqueHosts = new Set(drafts.map((draft) => draft.sourceHost).filter(Boolean)).size;

  const insights = [
    {
      title: 'Capture Completeness',
      detail: drafts.length
        ? `Average of ${avgFields} captured fields per draft across ${uniqueHosts} hosts.`
        : 'No draft payloads currently available.',
      tone: avgFields >= 12 ? 'good' : avgFields >= 7 ? 'accent' : 'warn',
      tag: `${avgFields} avg fields`
    },
    {
      title: 'Conversion Efficiency',
      detail: `${createdEvents} conversions from ${submittedEvents} submissions.`,
      tone: conversionRate >= 60 ? 'good' : conversionRate >= 30 ? 'accent' : 'warn',
      tag: `${conversionRate}% conversion`
    },
    {
      title: 'Queue Risk',
      detail: drafts.length > 6 ? 'Draft backlog is growing and may reduce freshness.' : 'Draft queue is at manageable volume.',
      tone: drafts.length > 6 ? 'warn' : 'good',
      tag: `${drafts.length} pending`
    },
    {
      title: 'Workflow Recommendation',
      detail:
        drafts.length > 0
          ? 'Convert the newest drafts first to preserve source context and data integrity.'
          : 'Capture flow is clear. Monitor for new submissions and keep userscript active.',
      tone: drafts.length > 0 ? 'accent' : 'good',
      tag: drafts.length > 0 ? 'convert next' : 'monitor'
    }
  ];
  renderInsightList(refs.insights, insights);
}

function renderSelectedDraft(draft) {
  if (!draft) {
    refs.selected.textContent = 'Select a draft to inspect captured fields.';
    return;
  }

  const payload = {
    formKey: draft.formKey,
    sourceUrl: draft.sourceUrl,
    companyHint: draft.companyHint,
    roleHint: draft.roleHint,
    fieldCount: draft.fieldCount,
    fields: draft.fields || {},
    pageContext: draft.pageContext || {},
    lastSeenAt: draft.lastSeenAt
  };
  refs.selected.textContent = JSON.stringify(payload, null, 2);
}

function renderDrafts(drafts) {
  refs.drafts.innerHTML = '';
  if (!drafts.length) {
    refs.drafts.appendChild(
      emptyState('No capture drafts yet. Install the userscript and complete a job form.')
    );
    renderSelectedDraft(null);
    return;
  }

  let selected = drafts.find((draft) => draft.formKey === state.selectedFormKey);
  if (!selected) {
    selected = drafts[0];
    state.selectedFormKey = selected.formKey;
  }
  renderSelectedDraft(selected);

  for (const draft of drafts.slice(0, 60)) {
    const li = document.createElement('li');
    li.className = 'card-item';
    li.innerHTML = `
      <p class="item-title">${draft.roleHint || 'Unknown role'} - ${draft.companyHint || draft.sourceHost || 'Unknown company'}</p>
      <p class="item-meta">${draft.fieldCount || 0} fields - ${formatDateTime(draft.lastSeenAt)} - ${draft.sourceHost || 'unknown host'}</p>
    `;

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const inspectButton = document.createElement('button');
    inspectButton.type = 'button';
    inspectButton.className = 'btn inline';
    inspectButton.textContent = 'Inspect';
    inspectButton.addEventListener('click', () => {
      state.selectedFormKey = draft.formKey;
      renderSelectedDraft(draft);
    });
    actions.appendChild(inspectButton);

    const createButton = document.createElement('button');
    createButton.type = 'button';
    createButton.className = 'btn inline primary';
    createButton.textContent = 'Create Application';
    createButton.addEventListener('click', async () => {
      try {
        await createApplicationFromDraft(draft.formKey);
        await refresh();
      } catch (error) {
        alert(`Could not convert draft: ${error.message}`);
      }
    });
    actions.appendChild(createButton);

    if (draft.sourceUrl) {
      const sourceLink = document.createElement('a');
      sourceLink.className = 'text-link';
      sourceLink.href = draft.sourceUrl;
      sourceLink.target = '_blank';
      sourceLink.rel = 'noopener';
      sourceLink.textContent = 'Open Source';
      actions.appendChild(sourceLink);
    }

    li.appendChild(actions);
    refs.drafts.appendChild(li);
  }
}

async function refresh() {
  try {
    const [drafts, events] = await Promise.all([
      fetchJson('/api/capture/drafts?limit=140'),
      fetchJson('/api/capture/events?limit=220')
    ]);

    renderStatus(drafts, events);
    renderMetrics(drafts, events);
    renderInsights(drafts, events);
    renderDrafts(drafts);
  } catch (error) {
    refs.status.className = 'hero-subtitle status-danger';
    refs.status.textContent = `Capture refresh failed: ${error.message}`;
  }
}

bindGlobalRefresh(refresh);
refresh();
startAutoRefresh(refresh, 15000);

initPremiumNavbar();
