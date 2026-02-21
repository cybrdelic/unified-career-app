import {
    JOB_STATUS_ORDER,
    activateNav,
    bindGlobalRefresh,
    createApplicationFromJob,
    createStatusSelect,
    emptyState,
    fetchJson,
    formatDate,
    initPremiumNavbar,
    markJobAsViewed,
    renderInsightList,
    setJobStatus,
    startAutoRefresh
} from './shared.js';

const VIEW_MODE_KEY = 'uca_tinder_view_mode';
const TINDER_INDEX_KEY = 'uca_tinder_index';
const FOUNDER_FILTER_KEY = 'uca_tinder_founder_filter';

const state = {
  viewMode: localStorage.getItem(VIEW_MODE_KEY) || 'tinder',
  tinderIndex: Number(localStorage.getItem(TINDER_INDEX_KEY) || '0'),
  founderOnly: localStorage.getItem(FOUNDER_FILTER_KEY) === '1',
  candidates: [],
  intelligenceMeta: null
};

const refs = {
  status: document.querySelector('#tinder-status'),
  metrics: document.querySelector('#tinder-metrics'),
  insights: document.querySelector('#tinder-insights'),
  queue: document.querySelector('#jobs-queue'),
  viewListButton: document.querySelector('#jobs-view-list-btn'),
  viewTinderButton: document.querySelector('#jobs-view-tinder-btn'),
  filterAllButton: document.querySelector('#jobs-filter-all-btn'),
  filterFounderButton: document.querySelector('#jobs-filter-founder-btn')
};

activateNav('tinder');

function syncViewButtons() {
  refs.viewListButton.classList.toggle('active', state.viewMode === 'list');
  refs.viewTinderButton.classList.toggle('active', state.viewMode === 'tinder');
}

function syncFilterButtons() {
  refs.filterAllButton?.classList.toggle('active', !state.founderOnly);
  refs.filterFounderButton?.classList.toggle('active', state.founderOnly);
}

function getTinderCandidates(jobs) {
  return [...jobs]
    .filter((job) => job.status === 'new' && Number(job.match_score || 0) >= 30)
    .sort((a, b) => {
      const intelligenceDelta =
        Number(b.intelligence_score ?? b.ranking_score ?? b.match_score ?? 0) -
        Number(a.intelligence_score ?? a.ranking_score ?? a.match_score ?? 0);
      if (intelligenceDelta !== 0) return intelligenceDelta;
      return Number(b.match_score || 0) - Number(a.match_score || 0);
    });
}

function renderStatus(jobs, candidates, meta = null) {
  const reviewed = Math.min(state.tinderIndex, candidates.length);
  const filterLabel = state.founderOnly ? 'follower-signal only' : 'all jobs';
  const linkedSignals = Number(meta?.signalLinked || 0);
  const followerLinked = Number(meta?.followerLinked || 0);
  refs.status.className = 'hero-subtitle';
  refs.status.textContent =
    `${candidates.length} cards from ${jobs.length} ranked job posts. Reviewed ${reviewed}. Filter: ${filterLabel}. Signal-linked: ${linkedSignals}, follower-linked: ${followerLinked}.`;
}

function renderMetrics(jobs, candidates) {
  refs.metrics.innerHTML = '';
  const interestedCount = jobs.filter((job) => job.status === 'interested').length;
  const hiddenCount = jobs.filter((job) => job.status === 'hidden').length;
  const sourceCount = new Set(jobs.map((job) => String(job.source || '').trim()).filter(Boolean)).size;
  const signalLinked = jobs.filter((job) => Number(job.signal_count || 0) > 0).length;
  const followerLinked = jobs.filter((job) => Number(job.follower_signal_count || 0) > 0).length;

  const cards = [
    ['Radar Jobs', jobs.length],
    ['Queue', candidates.length],
    ['Signal Linked', signalLinked],
    ['Follower Linked', followerLinked],
    ['Sources', sourceCount]
  ];

  for (const [label, value] of cards) {
    const card = document.createElement('div');
    card.className = 'stat-card';
    card.innerHTML = `<span class="stat-label">${label}</span><span class="stat-value">${value}</span>`;
    refs.metrics.appendChild(card);
  }

  const hiddenCard = document.createElement('div');
  hiddenCard.className = 'stat-card';
  hiddenCard.innerHTML = `<span class="stat-label">Hidden</span><span class="stat-value">${hiddenCount}</span>`;
  refs.metrics.appendChild(hiddenCard);

  const interestedCard = document.createElement('div');
  interestedCard.className = 'stat-card';
  interestedCard.innerHTML = `<span class="stat-label">Interested</span><span class="stat-value">${interestedCount}</span>`;
  refs.metrics.appendChild(interestedCard);
}

function renderInsights(jobs, candidates) {
  const reviewed = Math.min(state.tinderIndex, candidates.length);
  const remaining = Math.max(0, candidates.length - reviewed);
  const avgScore = candidates.length
    ? Math.round(candidates.reduce((sum, job) => sum + Number(job.match_score || 0), 0) / candidates.length)
    : 0;
  const avgIntelligence = candidates.length
    ? Math.round(
        candidates.reduce((sum, job) => sum + Number(job.intelligence_score || job.match_score || 0), 0) /
          candidates.length
      )
    : 0;
  const topScore = candidates.length ? Math.round(candidates[0].match_score || 0) : 0;
  const topIntelligence = candidates.length
    ? Math.round(candidates[0].intelligence_score || candidates[0].match_score || 0)
    : 0;
  const hiddenCount = jobs.filter((job) => job.status === 'hidden').length;
  const followerLinked = jobs.filter((job) => Number(job.follower_signal_count || 0) > 0).length;
  const signalLinked = jobs.filter((job) => Number(job.signal_count || 0) > 0).length;
  const sourceCounts = new Map();
  for (const job of jobs) {
    const source = String(job.source || 'unknown').trim().toLowerCase() || 'unknown';
    sourceCounts.set(source, (sourceCounts.get(source) || 0) + 1);
  }
  const topSources = [...sourceCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([source, count]) => `${source} (${count})`)
    .join(', ');

  const insights = [
    {
      title: 'Queue Pressure',
      detail: `${remaining} cards remaining after ${reviewed} reviewed decisions.`,
      tone: remaining > 10 ? 'warn' : 'good',
      tag: `${remaining} pending`
    },
    {
      title: 'Signal Quality',
      detail: candidates.length
        ? `Average queue score ${avgScore}% with top signal at ${topScore}%.`
        : 'No scored candidates currently available.',
      tone: avgScore >= 60 ? 'good' : avgScore >= 40 ? 'accent' : 'neutral',
      tag: `avg ${avgScore}%`
    },
    {
      title: 'Intelligence Ranking',
      detail: candidates.length
        ? `Average intelligence ${avgIntelligence} with top post at ${topIntelligence}.`
        : 'No intelligence-ranked job posts available.',
      tone: avgIntelligence >= 70 ? 'good' : avgIntelligence >= 50 ? 'accent' : 'neutral',
      tag: `top ${topIntelligence}`
    },
    {
      title: 'Decision Balance',
      detail: `${jobs.filter((job) => job.status === 'interested').length} interested versus ${hiddenCount} hidden outcomes.`,
      tone: 'accent',
      tag: 'outcome mix'
    },
    {
      title: 'Network Signals',
      detail: `${signalLinked} posts have matched team signals; ${followerLinked} include people who follow you.`,
      tone: followerLinked > 0 ? 'good' : signalLinked > 0 ? 'accent' : 'neutral',
      tag: `${followerLinked} follower hits`
    },
    {
      title: 'Source Coverage',
      detail: topSources ? `Top sources: ${topSources}.` : 'No source distribution available yet.',
      tone: sourceCounts.size >= 4 ? 'good' : sourceCounts.size >= 2 ? 'accent' : 'warn',
      tag: `${sourceCounts.size} sources`
    },
    {
      title: 'Workflow Recommendation',
      detail:
        remaining > 0
          ? 'Keep triaging until queue is below five, then promote highest scores into pipeline.'
          : 'Queue clear. Run automation quick sync to pull fresh radar signals.',
      tone: remaining > 0 ? 'warn' : 'good',
      tag: remaining > 0 ? 'triage now' : 'sync next'
    }
  ];
  renderInsightList(refs.insights, insights);
}

function renderListMode(jobs) {
  refs.queue.innerHTML = '';
  const list = document.createElement('ul');
  list.className = 'card-list';

  const items = [...jobs]
    .filter((job) => job.status !== 'archived')
    .sort((a, b) => {
      const intelligenceDelta =
        Number(b.intelligence_score ?? b.ranking_score ?? b.match_score ?? 0) -
        Number(a.intelligence_score ?? a.ranking_score ?? a.match_score ?? 0);
      if (intelligenceDelta !== 0) return intelligenceDelta;
      return Number(b.match_score || 0) - Number(a.match_score || 0);
    })
    .slice(0, 40);

  if (!items.length) {
    list.appendChild(emptyState('No radar jobs available.'));
    refs.queue.appendChild(list);
    return;
  }

  for (const job of items) {
    const li = document.createElement('li');
    li.className = job.viewed_at ? 'card-item viewed' : 'card-item';
    const reasons = Array.isArray(job.recommendation_reasons)
      ? job.recommendation_reasons.slice(0, 2).join(' ')
      : '';
    const intelligence = Math.round(job.intelligence_score || job.ranking_score || job.match_score || 0);
    const signalSummary =
      Number(job.signal_count || 0) > 0
        ? `${Number(job.signal_count || 0)} signals, ${Number(job.follower_signal_count || 0)} followers`
        : 'no network signals';
    li.innerHTML = `
      <p class="item-title">${job.title}</p>
      <p class="item-meta">${job.company_name} - ${job.location || 'location unknown'} - intelligence ${intelligence} - ${job.status}</p>
      <p class="item-meta">${signalSummary}${reasons ? ` - ${reasons}` : ''}</p>
    `;

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const createLeadButton = document.createElement('button');
    createLeadButton.type = 'button';
    createLeadButton.className = 'btn inline primary';
    createLeadButton.textContent = 'Create Lead';
    createLeadButton.addEventListener('click', async () => {
      try {
        await createApplicationFromJob(job.id);
        await refresh();
      } catch (error) {
        alert(`Could not create lead: ${error.message}`);
      }
    });
    actions.appendChild(createLeadButton);

    const statusSelect = createStatusSelect(job.status, JOB_STATUS_ORDER, async (nextStatus) => {
      try {
        await setJobStatus(job.id, nextStatus);
        await refresh();
      } catch (error) {
        alert(`Could not update job status: ${error.message}`);
      }
    });
    actions.appendChild(statusSelect);

    if (job.url) {
      const link = document.createElement('a');
      link.className = 'text-link';
      link.href = job.url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = 'Open';
      const markViewed = () => {
        li.classList.add('viewed');
        markJobAsViewed(job.id);
      };
      link.addEventListener('mousedown', (e) => {
        if (e.button === 0 || e.button === 1) markViewed();
      });
      link.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') markViewed();
      });
      link.addEventListener('click', () => {
        // Let the default link behavior happen; refresh shortly so viewed state syncs from DB.
        setTimeout(() => refresh(), 120);
      });
      actions.appendChild(link);
    }

    li.appendChild(actions);
    list.appendChild(li);
  }

  refs.queue.appendChild(list);
}

async function tinderAction(status, createLead = false) {
  const current = state.candidates[state.tinderIndex];
  if (!current) return;

  const topCard = refs.queue.querySelector('.tinder-card');
  if (topCard) {
    topCard.classList.add(status === 'interested' ? 'swipe-right' : 'swipe-left');
    await new Promise((resolve) => setTimeout(resolve, 220));
  }

  try {
    await setJobStatus(current.id, status);
    if (createLead) {
      await createApplicationFromJob(current.id);
    }
    state.tinderIndex += 1;
    localStorage.setItem(TINDER_INDEX_KEY, String(state.tinderIndex));
    await refresh();
  } catch (error) {
    alert(`Tinder action failed: ${error.message}`);
  }
}

function renderTinderMode(jobs) {
  refs.queue.innerHTML = '';
  state.candidates = getTinderCandidates(jobs);

  if (!state.candidates.length) {
    const list = document.createElement('ul');
    list.className = 'card-list';
    list.appendChild(emptyState('No cards in queue. Run capture/automation and return here.'));
    refs.queue.appendChild(list);
    return;
  }

  if (state.tinderIndex >= state.candidates.length) {
    state.tinderIndex = 0;
    localStorage.setItem(TINDER_INDEX_KEY, '0');
  }

  const current = state.candidates[state.tinderIndex];
  const remaining = state.candidates.slice(state.tinderIndex, state.tinderIndex + 3);
  const reviewed = Math.min(state.tinderIndex, state.candidates.length);
  const progress = Math.round((reviewed / state.candidates.length) * 100);

  const shell = document.createElement('div');
  shell.className = 'tinder-shell';

  const meta = document.createElement('div');
  meta.className = 'tinder-meta';
  meta.innerHTML = `<span>Queue</span><span>${reviewed} / ${state.candidates.length}</span>`;
  shell.appendChild(meta);

  const progressBar = document.createElement('div');
  progressBar.className = 'tinder-progress';
  const progressFill = document.createElement('div');
  progressFill.className = 'tinder-progress-fill';
  progressFill.style.width = `${progress}%`;
  progressBar.appendChild(progressFill);
  shell.appendChild(progressBar);

  const stack = document.createElement('div');
  stack.className = 'tinder-stack';
  for (const job of remaining) {
    const intelligence = Math.round(job.intelligence_score || job.ranking_score || job.match_score || 0);
    const signalCount = Number(job.signal_count || 0);
    const followerSignals = Number(job.follower_signal_count || 0);
    const topHandles = Array.isArray(job.social_matches)
      ? job.social_matches
          .slice(0, 2)
          .map((match) => `@${match.twitterHandle}`)
          .join(', ')
      : '';
    const reasons = Array.isArray(job.recommendation_reasons)
      ? job.recommendation_reasons.slice(0, 2)
      : [];
    const card = document.createElement('article');
    card.className = job.viewed_at ? 'tinder-card viewed' : 'tinder-card';
    card.innerHTML = `
      <span class="tinder-score">${Math.round(job.match_score || 0)}% match</span>
      <span class="tinder-score">intelligence ${intelligence}</span>
      <h3 class="tinder-title">${job.title}</h3>
      <p class="tinder-company">${job.company_name}<span class="tinder-source">${job.source}</span></p>
      <p class="item-meta">${job.location || 'location unknown'} - ${job.remote_type || 'unknown'} - ${job.status}</p>
      <div class="item-tags">
        <span class="tag">id: ${job.id}</span>
        <span class="tag">collected: ${formatDate(job.collected_at)}</span>
        <span class="tag${followerSignals > 0 ? ' good' : ''}">${signalCount} signals</span>
        <span class="tag${followerSignals > 0 ? ' good' : ''}">${followerSignals} followers</span>
      </div>
      ${topHandles ? `<p class="item-meta">Network: ${topHandles}</p>` : ''}
      ${reasons.length ? `<p class="item-meta">${reasons.join(' ')}</p>` : ''}
      ${job.url ? `<a class="text-link" data-job-open href="${job.url}" target="_blank" rel="noopener">Open listing</a>` : '<span class="item-meta">No URL</span>'}
    `;

    const openLink = card.querySelector('a[data-job-open]');
    if (openLink) {
      const markViewed = () => {
        card.classList.add('viewed');
        markJobAsViewed(job.id);
      };
      openLink.addEventListener('mousedown', (e) => {
        if (e.button === 0 || e.button === 1) markViewed();
      });
      openLink.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') markViewed();
      });
    }
    stack.appendChild(card);
  }
  shell.appendChild(stack);

  const actions = document.createElement('div');
  actions.className = 'tinder-actions';

  const skipButton = document.createElement('button');
  skipButton.type = 'button';
  skipButton.className = 'btn inline';
  skipButton.textContent = 'Skip';
  skipButton.addEventListener('click', () => tinderAction('hidden'));
  actions.appendChild(skipButton);

  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.className = 'btn inline secondary';
  saveButton.textContent = 'Save';
  saveButton.addEventListener('click', () => tinderAction('interested'));
  actions.appendChild(saveButton);

  const leadButton = document.createElement('button');
  leadButton.type = 'button';
  leadButton.className = 'btn inline primary';
  leadButton.textContent = 'Save + Lead';
  leadButton.addEventListener('click', () => tinderAction('interested', true));
  actions.appendChild(leadButton);

  const openButton = document.createElement('button');
  openButton.type = 'button';
  openButton.className = 'btn inline';
  openButton.textContent = 'Open';
  openButton.addEventListener('click', async () => {
    if (current?.url) {
      await markJobAsViewed(current.id);
      window.open(current.url, '_blank', 'noopener');
      await refresh();
    }
  });
  actions.appendChild(openButton);

  shell.appendChild(actions);
  refs.queue.appendChild(shell);
}

function handleKeyboard(event) {
  if (state.viewMode !== 'tinder') return;
  const tagName = document.activeElement?.tagName;
  if (tagName === 'INPUT' || tagName === 'SELECT' || tagName === 'TEXTAREA') return;

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    tinderAction('hidden');
    return;
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    tinderAction('interested');
    return;
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    tinderAction('interested', true);
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    const current = state.candidates[state.tinderIndex];
    if (current?.url) {
      markJobAsViewed(current.id);
      window.open(current.url, '_blank', 'noopener');
      refresh();
    }
  }
}

async function refresh() {
  try {
    const followerParam = state.founderOnly ? '&followerSignals=1' : '';
    const onlyNewParam = state.viewMode === 'tinder' ? '&onlyNew=1' : '&onlyNew=0';
    const payload = await fetchJson(
      `/api/jobs/intelligence?limit=260&mode=tinder${followerParam}${onlyNewParam}`
    );
    const jobs = Array.isArray(payload) ? payload : Array.isArray(payload?.jobs) ? payload.jobs : [];
    state.intelligenceMeta = payload?.meta || null;
    const candidates = getTinderCandidates(jobs);

    renderStatus(jobs, candidates, state.intelligenceMeta);
    renderMetrics(jobs, candidates);
    renderInsights(jobs, candidates);
    syncViewButtons();
    syncFilterButtons();

    if (state.viewMode === 'list') {
      renderListMode(jobs);
    } else {
      renderTinderMode(jobs);
    }
  } catch (error) {
    refs.status.className = 'hero-subtitle status-danger';
    refs.status.textContent = `Tinder refresh failed: ${error.message}`;
  }
}

refs.viewListButton.addEventListener('click', async () => {
  state.viewMode = 'list';
  localStorage.setItem(VIEW_MODE_KEY, state.viewMode);
  syncViewButtons();
  await refresh();
});

refs.viewTinderButton.addEventListener('click', async () => {
  state.viewMode = 'tinder';
  localStorage.setItem(VIEW_MODE_KEY, state.viewMode);
  syncViewButtons();
  await refresh();
});

refs.filterAllButton?.addEventListener('click', async () => {
  state.founderOnly = false;
  localStorage.setItem(FOUNDER_FILTER_KEY, '0');
  state.tinderIndex = 0;
  localStorage.setItem(TINDER_INDEX_KEY, '0');
  syncFilterButtons();
  await refresh();
});

refs.filterFounderButton?.addEventListener('click', async () => {
  state.founderOnly = true;
  localStorage.setItem(FOUNDER_FILTER_KEY, '1');
  state.tinderIndex = 0;
  localStorage.setItem(TINDER_INDEX_KEY, '0');
  syncFilterButtons();
  await refresh();
});

window.addEventListener('keydown', handleKeyboard);
bindGlobalRefresh(refresh);
refresh();
startAutoRefresh(refresh, 15000);

initPremiumNavbar();
