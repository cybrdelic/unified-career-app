import {
    activateNav,
    bindGlobalRefresh,
    emptyState,
    fetchJson,
    initPremiumNavbar,
    renderInsightList
} from './shared.js';

const state = {
  sections: [],
  query: '',
  category: 'all',
  selectedSlug: null
};

const refs = {
  status: document.querySelector('#docs-status'),
  search: document.querySelector('#docs-search'),
  clearSearchButton: document.querySelector('#docs-clear-search'),
  categories: document.querySelector('#docs-categories'),
  insights: document.querySelector('#docs-insights'),
  resultsCount: document.querySelector('#docs-results-count'),
  grid: document.querySelector('#docs-grid'),
  readerBody: document.querySelector('#docs-reader-body')
};

activateNav('docs');

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getFilteredSections() {
  const query = state.query.trim().toLowerCase();
  return state.sections.filter((section) => {
    if (state.category !== 'all' && section.category !== state.category) {
      return false;
    }
    if (!query) return true;
    const haystack = [section.title, section.summary, section.content, section.category]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });
}

function renderStatus(filteredSections) {
  refs.status.className = 'hero-subtitle';
  refs.status.textContent =
    `${filteredSections.length} section${filteredSections.length === 1 ? '' : 's'} shown. Press / to focus search.`;
}

function renderInsights(filteredSections) {
  const categories = [...new Set(filteredSections.map((section) => section.category))];
  const topCategory = categories[0] || 'none';
  const queryDensity = state.query ? filteredSections.length : state.sections.length;
  const insights = [
    {
      title: 'Coverage Visibility',
      detail: `${filteredSections.length} docs visible across ${categories.length} categories in this filter scope.`,
      tone: filteredSections.length > 0 ? 'good' : 'warn',
      tag: `${categories.length} categories`
    },
    {
      title: 'Search Signal',
      detail: state.query
        ? `Query "${state.query}" returned ${filteredSections.length} results.`
        : 'No query applied; showing full knowledge inventory.',
      tone: state.query && filteredSections.length === 0 ? 'danger' : 'accent',
      tag: `${queryDensity} indexed`
    },
    {
      title: 'Domain Focus',
      detail: `Most immediate category context: ${topCategory}.`,
      tone: 'neutral',
      tag: `filter: ${state.category}`
    },
    {
      title: 'Workflow Recommendation',
      detail:
        filteredSections.length > 0
          ? 'Open one section, execute action items, then return for next stage-specific playbook.'
          : 'Clear query or broaden category to recover discoverability.',
      tone: filteredSections.length > 0 ? 'good' : 'warn',
      tag: filteredSections.length > 0 ? 'actionable' : 'adjust filter'
    }
  ];
  renderInsightList(refs.insights, insights);
}

function renderCategories() {
  refs.categories.innerHTML = '';
  const allCategories = ['all', ...new Set(state.sections.map((section) => section.category))];
  for (const category of allCategories) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `toggle-btn${state.category === category ? ' active' : ''}`;
    button.textContent = category;
    button.addEventListener('click', () => {
      state.category = category;
      render();
    });
    refs.categories.appendChild(button);
  }
}

function renderGrid(filteredSections) {
  refs.grid.innerHTML = '';
  refs.resultsCount.textContent = `${filteredSections.length} results`;

  if (!filteredSections.length) {
    refs.grid.appendChild(emptyState('No docs match your query.'));
    return;
  }

  for (const section of filteredSections) {
    const li = document.createElement('li');
    li.className = `doc-card${section.slug === state.selectedSlug ? ' active' : ''}`;
    li.tabIndex = 0;
    li.innerHTML = `
      <p class="doc-card-category">${escapeHtml(section.category)}</p>
      <p class="doc-card-title">${escapeHtml(section.title)}</p>
      <p class="doc-card-summary">${escapeHtml(section.summary)}</p>
    `;
    const select = () => {
      state.selectedSlug = section.slug;
      render();
    };
    li.addEventListener('click', select);
    li.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        select();
      }
    });
    refs.grid.appendChild(li);
  }
}

function renderReader(filteredSections) {
  let section = filteredSections.find((item) => item.slug === state.selectedSlug);
  if (!section && filteredSections.length) {
    section = filteredSections[0];
    state.selectedSlug = section.slug;
  }
  if (!section) {
    refs.readerBody.innerHTML = '<p class="empty-state">Select a section to read details.</p>';
    return;
  }

  const paragraphs = String(section.content || '')
    .split(/\n{2,}/g)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${escapeHtml(block)}</p>`)
    .join('');

  refs.readerBody.innerHTML = `
    <article>
      <h3 class="docs-reader-title">${escapeHtml(section.title)}</h3>
      <p class="docs-reader-subtitle">${escapeHtml(section.category)} - ${escapeHtml(section.summary)}</p>
      <div class="docs-content">${paragraphs}</div>
    </article>
  `;
}

function render() {
  const filteredSections = getFilteredSections();
  renderStatus(filteredSections);
  renderInsights(filteredSections);
  renderCategories();
  renderGrid(filteredSections);
  renderReader(filteredSections);
}

function bindInteractions() {
  let searchDebounceId = null;
  refs.search?.addEventListener('input', () => {
    const nextQuery = refs.search.value || '';
    clearTimeout(searchDebounceId);
    searchDebounceId = setTimeout(() => {
      state.query = nextQuery;
      render();
    }, 120);
  });

  refs.clearSearchButton?.addEventListener('click', () => {
    refs.search.value = '';
    state.query = '';
    render();
  });

  window.addEventListener('keydown', (event) => {
    if (event.key !== '/') return;
    const active = document.activeElement;
    if (active && ['INPUT', 'TEXTAREA'].includes(active.tagName)) return;
    event.preventDefault();
    refs.search?.focus();
  });
}

async function refresh() {
  try {
    const payload = await fetchJson('/api/docs');
    state.sections = Array.isArray(payload.sections) ? payload.sections : [];
    render();
  } catch (error) {
    refs.status.className = 'hero-subtitle status-danger';
    refs.status.textContent = `Docs refresh failed: ${error.message}`;
  }
}

bindGlobalRefresh(refresh);
bindInteractions();
refresh();

initPremiumNavbar();
