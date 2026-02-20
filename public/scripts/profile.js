import {
  activateNav,
  bindGlobalRefresh,
  emptyState,
  fetchJson,
  formatDateTime,
  renderInsightList,
  renderMissionFlow,
  initPremiumNavbar
} from './shared.js';

const state = {
  resumes: [],
  context: null,
  selectedResumeId: null,
  draft: null,
  dirty: false,
  preferences: {
    workType: [],
    jobTypes: [],
    roles: [],
    salaryMin: null,
    salaryMax: null,
    skills: []
  }
};

const refs = {
  status: document.querySelector('#profile-status'),
  metrics: document.querySelector('#profile-metrics'),
  insights: document.querySelector('#profile-insights'),
  resumeList: document.querySelector('#resume-list'),
  newResumeButton: document.querySelector('#new-resume-btn'),
  duplicateResumeButton: document.querySelector('#duplicate-resume-btn'),
  deleteResumeButton: document.querySelector('#delete-resume-btn'),
  saveResumeButton: document.querySelector('#save-resume-btn'),
  form: document.querySelector('#resume-form'),
  titleInput: document.querySelector('#resume-title'),
  fullNameInput: document.querySelector('#resume-full-name'),
  targetRoleInput: document.querySelector('#resume-target-role'),
  locationInput: document.querySelector('#resume-location'),
  emailInput: document.querySelector('#resume-email'),
  phoneInput: document.querySelector('#resume-phone'),
  websiteInput: document.querySelector('#resume-website'),
  githubUrlInput: document.querySelector('#resume-github-url'),
  linkedinUrlInput: document.querySelector('#resume-linkedin-url'),
  summaryInput: document.querySelector('#resume-summary'),
  skillsInput: document.querySelector('#resume-skills'),
  experienceEditor: document.querySelector('#experience-editor'),
  projectsEditor: document.querySelector('#projects-editor'),
  educationEditor: document.querySelector('#education-editor'),
  addExperienceButton: document.querySelector('#add-experience-btn'),
  addProjectButton: document.querySelector('#add-project-btn'),
  addEducationButton: document.querySelector('#add-education-btn'),
  preview: document.querySelector('#resume-preview'),
  contextGithub: document.querySelector('#context-github'),
  contextSkills: document.querySelector('#context-skills'),
  contextRoles: document.querySelector('#context-roles'),
  contextCompanies: document.querySelector('#context-companies')
};

activateNav('profile');

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function markDirty() {
  state.dirty = true;
}

function safeHttpUrl(value) {
  const text = String(value || '').trim();
  if (!text) return null;
  if (/^https?:\/\//i.test(text)) return text;
  return null;
}

function parseTokenList(value, maxItems = 120, maxLength = 120) {
  const source = String(value || '')
    .split(/\n|,/g)
    .map((item) => item.trim())
    .filter(Boolean);
  const output = [];
  const seen = new Set();
  for (const item of source) {
    const clipped = item.slice(0, maxLength);
    const key = clipped.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    output.push(clipped);
    if (output.length >= maxItems) break;
  }
  return output;
}

function createBlankResume(context = null) {
  return {
    title: 'New Resume',
    fullName: '',
    targetRole: context?.roleSignals?.[0]?.role || '',
    location: '',
    email: '',
    phone: '',
    website: '',
    githubUrl: '',
    linkedinUrl: '',
    summary: '',
    skills: (context?.topSkills || []).slice(0, 8).map((skill) => skill.name),
    experience: [],
    projects: [],
    education: [],
    githubContext: []
  };
}

function cloneResume(resume) {
  return JSON.parse(JSON.stringify(resume));
}

function normalizeResume(resume) {
  const base = resume && typeof resume === 'object' ? resume : {};
  return {
    id: Number(base.id || 0) || null,
    title: String(base.title || 'Untitled Resume'),
    fullName: String(base.fullName || ''),
    targetRole: String(base.targetRole || ''),
    location: String(base.location || ''),
    email: String(base.email || ''),
    phone: String(base.phone || ''),
    website: String(base.website || ''),
    githubUrl: String(base.githubUrl || ''),
    linkedinUrl: String(base.linkedinUrl || ''),
    summary: String(base.summary || ''),
    skills: Array.isArray(base.skills) ? base.skills.map((item) => String(item)).filter(Boolean) : [],
    experience: Array.isArray(base.experience) ? base.experience : [],
    projects: Array.isArray(base.projects) ? base.projects : [],
    education: Array.isArray(base.education) ? base.education : [],
    githubContext: Array.isArray(base.githubContext) ? base.githubContext : [],
    updatedAt: base.updatedAt || null,
    createdAt: base.createdAt || null
  };
}

function setButtonBusy(button, busy, idleText, busyText) {
  if (!button) return;
  button.disabled = busy;
  button.textContent = busy ? busyText : idleText;
}

function bindGlobalActions() {
  bindGlobalRefresh(refresh);
}

function buildProfileFlowSteps(activeStep, signals) {
  const current = String(activeStep || 'profile');
  const stepState = (key) => {
    if (current === key) return 'active';
    if (key === 'profile' && signals.resumeCount > 0) return 'done';
    if (key === 'automation' && signals.automationHealthy) return 'done';
    return 'pending';
  };

  return [
    { label: 'Radar', state: stepState('radar'), href: '/tinder.html' },
    { label: 'Capture', state: stepState('capture'), href: '/capture.html' },
    { label: 'Pipeline', state: stepState('pipeline'), href: '/pipeline.html' },
    { label: 'Profile', state: stepState('profile'), href: '/profile.html' },
    { label: 'Automation', state: stepState('automation'), href: '/automation.html' },
    { label: 'Brief', state: stepState('brief'), href: '/docs.html' }
  ];
}

function renderProfileMission() {
  const resumeCount = state.resumes.length;
  const draft = state.draft || createBlankResume(state.context);
  const hasTarget = Boolean(String(draft.targetRole || '').trim());
  const hasSummary = Boolean(String(draft.summary || '').trim());
  const hasSkills = Array.isArray(draft.skills) && draft.skills.length > 0;

  let objective = 'Create a role-targeted resume variant and keep it production ready.';
  let detail = `${resumeCount} stored variant${resumeCount === 1 ? '' : 's'}; ${state.context?.githubRepos?.length || 0} GitHub repos in context.`;
  let primaryAction = {
    label: 'Save Current Resume',
    onClick: async () => {
      await saveResume();
    }
  };

  if (resumeCount === 0) {
    objective = 'Create the first resume variant.';
    detail = 'Start with identity, target role, and summary before adding experience/project blocks.';
    primaryAction = {
      label: 'Create New Resume',
      onClick: async () => {
        createNewResume();
      }
    };
  } else if (!hasTarget) {
    objective = 'Set a target role before editing deeper sections.';
    detail = 'Role specificity drives skill/project selection and resume relevance.';
    primaryAction = {
      label: 'Set Target Role',
      onClick: async () => {
        refs.targetRoleInput?.focus();
      }
    };
  } else if (!hasSummary) {
    objective = 'Write the role-specific summary now.';
    detail = 'Summary is the first screening surface and should capture impact and scope.';
    primaryAction = {
      label: 'Write Summary',
      onClick: async () => {
        refs.summaryInput?.focus();
      }
    };
  } else if (!hasSkills) {
    objective = 'Add role-relevant skills to complete resume baseline.';
    detail = 'Use GitHub context skills to quickly seed credible technical coverage.';
    primaryAction = {
      label: 'Focus Skills',
      onClick: async () => {
        refs.skillsInput?.focus();
      }
    };
  } else if (state.dirty) {
    objective = 'Save pending resume edits.';
    detail = 'Draft has unsaved modifications.';
  }

  renderMissionFlow({
    page: 'Profile Assembly',
    phase: 'PROFILE',
    objective,
    detail,
    steps: buildProfileFlowSteps('profile', {
      resumeCount,
      automationHealthy: true
    }),
    primaryAction,
    secondaryActions: [
      { label: 'Duplicate Variant', onClick: async () => { duplicateCurrentResume(); } },
      { label: 'Open Pipeline', href: '/pipeline.html' },
      { label: 'Resume Strategy Docs', href: '/docs.html' }
    ]
  });
}

function renderStatus() {
  const resumeCount = state.resumes.length;
  const selected = state.resumes.find((resume) => resume.id === state.selectedResumeId);
  refs.status.className = 'hero-subtitle';
  if (!selected) {
    refs.status.textContent = `${resumeCount} resume variant${resumeCount === 1 ? '' : 's'} available.`;
    return;
  }
  refs.status.textContent = `Editing "${selected.title}" - last updated ${formatDateTime(selected.updatedAt)}.`;
}

function renderMetrics() {
  refs.metrics.innerHTML = '';
  const cards = [
    ['Resumes', state.resumes.length],
    ['GitHub Repos', state.context?.githubRepos?.length || 0],
    ['Skills In Context', state.context?.topSkills?.length || 0],
    ['Role Signals', state.context?.roleSignals?.length || 0]
  ];
  for (const [label, value] of cards) {
    const card = document.createElement('div');
    card.className = 'stat-card';
    card.innerHTML = `<span class="stat-label">${escapeHtml(label)}</span><span class="stat-value">${escapeHtml(value)}</span>`;
    refs.metrics.appendChild(card);
  }
}

function renderProfileOpsInsights() {
  const draft = state.draft || createBlankResume(state.context);
  const experienceCount = Array.isArray(draft.experience) ? draft.experience.length : 0;
  const projectCount = Array.isArray(draft.projects) ? draft.projects.length : 0;
  const educationCount = Array.isArray(draft.education) ? draft.education.length : 0;
  const skillsCount = Array.isArray(draft.skills) ? draft.skills.length : 0;
  const targetRole = String(draft.targetRole || '').trim();

  const insights = [
    {
      title: 'Variant Coverage',
      detail: `${state.resumes.length} stored resume variants are available for targeted workflows.`,
      tone: state.resumes.length > 0 ? 'good' : 'warn',
      tag: `${state.resumes.length} variants`
    },
    {
      title: 'Content Completeness',
      detail: `${experienceCount} experience, ${projectCount} projects, ${educationCount} education blocks in active draft.`,
      tone: experienceCount > 0 && projectCount > 0 ? 'good' : 'accent',
      tag: 'structure check'
    },
    {
      title: 'Skill Density',
      detail: skillsCount > 0
        ? `${skillsCount} explicit skills listed for ATS and recruiter scanning.`
        : 'No explicit skills listed in active draft.',
      tone: skillsCount >= 8 ? 'good' : skillsCount >= 4 ? 'accent' : 'warn',
      tag: `${skillsCount} skills`
    },
    {
      title: 'Workflow Recommendation',
      detail: targetRole
        ? 'Tune summary and projects to the active role, then save and validate preview output.'
        : 'Set target role first, then align skills, projects, and summary language.',
      tone: targetRole ? 'good' : 'warn',
      tag: targetRole ? 'role-aligned' : 'role missing'
    }
  ];
  renderInsightList(refs.insights, insights);
}

function renderResumeList() {
  refs.resumeList.innerHTML = '';
  if (!state.resumes.length) {
    refs.resumeList.appendChild(emptyState('No resumes yet. Create your first role-specific resume.'));
    return;
  }

  for (const resume of state.resumes) {
    const item = document.createElement('li');
    item.className = `resume-list-item${resume.id === state.selectedResumeId ? ' active' : ''}`;
    item.innerHTML = `
      <p class="resume-list-title">${escapeHtml(resume.title)}</p>
      <p class="resume-list-meta">${escapeHtml(resume.targetRole || 'target role not set')}</p>
      <p class="resume-list-meta">Updated ${escapeHtml(formatDateTime(resume.updatedAt))}</p>
    `;
    item.addEventListener('click', () => selectResume(resume.id));
    refs.resumeList.appendChild(item);
  }
}

function renderSimpleContextList(target, rows, emptyMessage, mapRow) {
  if (!target) return;
  target.innerHTML = '';
  if (!rows.length) {
    const li = document.createElement('li');
    li.className = 'context-item';
    li.innerHTML = `<p class="context-item-meta">${escapeHtml(emptyMessage)}</p>`;
    target.appendChild(li);
    return;
  }
  for (const row of rows) {
    target.appendChild(mapRow(row));
  }
}

function addSkillToDraft(name) {
  const token = String(name || '').trim();
  if (!token) return;
  const exists = state.draft.skills.some((skill) => skill.toLowerCase() === token.toLowerCase());
  if (!exists) {
    markDirty();
    state.draft.skills.push(token);
    refs.skillsInput.value = state.draft.skills.join(', ');
    renderResumePreview();
  }
}

function addProjectToDraft(repo) {
  if (!repo) return;
  markDirty();
  const entry = {
    name: String(repo.name || 'Repository'),
    url: String(repo.url || ''),
    description: String(repo.description || ''),
    highlights: []
  };
  state.draft.projects.push(entry);
  renderProjectsEditor();
  renderResumePreview();
}

function renderContext() {
  const context = state.context || {
    githubRepos: [],
    topSkills: [],
    roleSignals: [],
    companySignals: []
  };

  renderSimpleContextList(
    refs.contextGithub,
    context.githubRepos.slice(0, 18),
    'No GitHub repositories detected in project data yet.',
    (repo) => {
      const li = document.createElement('li');
      li.className = 'context-item';
      const url = safeHttpUrl(repo.url);
      li.innerHTML = `
        <div class="context-item-row">
          <div>
            <p class="context-item-title">${escapeHtml(repo.name || 'Repository')}</p>
            <p class="context-item-meta">${escapeHtml(repo.tier || 'tier n/a')} - score ${escapeHtml(repo.score ?? '-')}</p>
          </div>
        </div>
        <div class="card-actions"></div>
      `;
      const actions = li.querySelector('.card-actions');
      const addButton = document.createElement('button');
      addButton.type = 'button';
      addButton.className = 'btn inline secondary';
      addButton.textContent = 'Use Project';
      addButton.addEventListener('click', () => addProjectToDraft(repo));
      actions.appendChild(addButton);
      if (url) {
        const link = document.createElement('a');
        link.className = 'text-link';
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'Open Repo';
        actions.appendChild(link);
      }
      return li;
    }
  );

  renderSimpleContextList(
    refs.contextSkills,
    context.topSkills.slice(0, 24),
    'No skills data available yet.',
    (skill) => {
      const li = document.createElement('li');
      li.className = 'context-item';
      li.innerHTML = `
        <div class="context-item-row">
          <div>
            <p class="context-item-title">${escapeHtml(skill.name)}</p>
            <p class="context-item-meta">${escapeHtml(skill.category || 'category n/a')}</p>
          </div>
        </div>
      `;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn inline';
      button.textContent = 'Add Skill';
      button.addEventListener('click', () => addSkillToDraft(skill.name));
      li.querySelector('.context-item-row').appendChild(button);
      return li;
    }
  );

  renderSimpleContextList(
    refs.contextRoles,
    context.roleSignals.slice(0, 12),
    'No role frequency data yet.',
    (signal) => {
      const li = document.createElement('li');
      li.className = 'context-item';
      li.innerHTML = `
        <div class="context-item-row">
          <div>
            <p class="context-item-title">${escapeHtml(signal.role)}</p>
            <p class="context-item-meta">${escapeHtml(signal.count)} applications</p>
          </div>
        </div>
      `;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn inline';
      button.textContent = 'Use Role';
      button.addEventListener('click', () => {
        state.draft.targetRole = String(signal.role || '');
        refs.targetRoleInput.value = state.draft.targetRole;
        renderResumePreview();
      });
      li.querySelector('.context-item-row').appendChild(button);
      return li;
    }
  );

  renderSimpleContextList(
    refs.contextCompanies,
    context.companySignals.slice(0, 12),
    'No company signal data yet.',
    (signal) => {
      const li = document.createElement('li');
      li.className = 'context-item';
      li.innerHTML = `
        <p class="context-item-title">${escapeHtml(signal.companyName)}</p>
        <p class="context-item-meta">${escapeHtml(signal.count)} applications tracked</p>
      `;
      return li;
    }
  );
}

function getInputValue(input) {
  return String(input?.value || '').trim();
}

function syncDraftFromInputs() {
  if (!state.draft) return;
  state.draft.title = getInputValue(refs.titleInput) || 'Untitled Resume';
  state.draft.fullName = getInputValue(refs.fullNameInput);
  state.draft.targetRole = getInputValue(refs.targetRoleInput);
  state.draft.location = getInputValue(refs.locationInput);
  state.draft.email = getInputValue(refs.emailInput);
  state.draft.phone = getInputValue(refs.phoneInput);
  state.draft.website = getInputValue(refs.websiteInput);
  state.draft.githubUrl = getInputValue(refs.githubUrlInput);
  state.draft.linkedinUrl = getInputValue(refs.linkedinUrlInput);
  state.draft.summary = getInputValue(refs.summaryInput);
  state.draft.skills = parseTokenList(refs.skillsInput?.value || '', 120, 120);
}

function populateBaseInputs() {
  const draft = state.draft || createBlankResume(state.context);
  refs.titleInput.value = draft.title || '';
  refs.fullNameInput.value = draft.fullName || '';
  refs.targetRoleInput.value = draft.targetRole || '';
  refs.locationInput.value = draft.location || '';
  refs.emailInput.value = draft.email || '';
  refs.phoneInput.value = draft.phone || '';
  refs.websiteInput.value = draft.website || '';
  refs.githubUrlInput.value = draft.githubUrl || '';
  refs.linkedinUrlInput.value = draft.linkedinUrl || '';
  refs.summaryInput.value = draft.summary || '';
  refs.skillsInput.value = (draft.skills || []).join(', ');
}

function createEditorSectionTitle(text) {
  const title = document.createElement('p');
  title.className = 'section-editor-title';
  title.textContent = text;
  return title;
}

function createInputLabel(labelText, input) {
  const label = document.createElement('label');
  label.textContent = labelText;
  label.appendChild(input);
  return label;
}

function createTextInput(value, onInput, className = 'input-field') {
  const input = document.createElement('input');
  input.className = className;
  input.value = value || '';
  input.addEventListener('input', () => {
    markDirty();
    onInput(input.value);
  });
  return input;
}

function createTextArea(value, onInput, rows = 3) {
  const textarea = document.createElement('textarea');
  textarea.className = 'input-field';
  textarea.rows = rows;
  textarea.value = value || '';
  textarea.addEventListener('input', () => {
    markDirty();
    onInput(textarea.value);
  });
  return textarea;
}

function parseLineItems(value, maxItems = 10, maxLength = 320) {
  return String(value || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, maxItems)
    .map((line) => line.slice(0, maxLength));
}

function renderExperienceEditor() {
  refs.experienceEditor.innerHTML = '';
  const rows = state.draft.experience || [];
  if (!rows.length) {
    refs.experienceEditor.appendChild(emptyState('No experience entries yet.'));
    return;
  }

  rows.forEach((row, index) => {
    const item = document.createElement('article');
    item.className = 'section-editor-item';

    const head = document.createElement('div');
    head.className = 'section-editor-head';
    head.appendChild(createEditorSectionTitle(`Experience ${index + 1}`));
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'btn inline';
    removeButton.textContent = 'Remove';
    removeButton.addEventListener('click', () => {
      markDirty();
      state.draft.experience.splice(index, 1);
      renderExperienceEditor();
      renderResumePreview();
    });
    head.appendChild(removeButton);
    item.appendChild(head);

    const grid = document.createElement('div');
    grid.className = 'resume-form-grid';
    grid.appendChild(
      createInputLabel(
        'Company',
        createTextInput(row.company || '', (value) => {
          row.company = value;
          renderResumePreview();
        })
      )
    );
    grid.appendChild(
      createInputLabel(
        'Role',
        createTextInput(row.role || '', (value) => {
          row.role = value;
          renderResumePreview();
        })
      )
    );
    grid.appendChild(
      createInputLabel(
        'Start',
        createTextInput(row.startDate || '', (value) => {
          row.startDate = value;
          renderResumePreview();
        })
      )
    );
    grid.appendChild(
      createInputLabel(
        'End',
        createTextInput(row.endDate || '', (value) => {
          row.endDate = value;
          renderResumePreview();
        })
      )
    );
    const locationLabel = createInputLabel(
      'Location',
      createTextInput(row.location || '', (value) => {
        row.location = value;
        renderResumePreview();
      })
    );
    locationLabel.classList.add('full');
    grid.appendChild(locationLabel);
    const highlightsLabel = createInputLabel(
      'Highlights (one per line)',
      createTextArea((row.highlights || []).join('\n'), (value) => {
        row.highlights = parseLineItems(value);
        renderResumePreview();
      }, 4)
    );
    highlightsLabel.classList.add('full');
    grid.appendChild(highlightsLabel);
    item.appendChild(grid);

    refs.experienceEditor.appendChild(item);
  });
}

function renderProjectsEditor() {
  refs.projectsEditor.innerHTML = '';
  const rows = state.draft.projects || [];
  if (!rows.length) {
    refs.projectsEditor.appendChild(emptyState('No project entries yet.'));
    return;
  }

  rows.forEach((row, index) => {
    const item = document.createElement('article');
    item.className = 'section-editor-item';

    const head = document.createElement('div');
    head.className = 'section-editor-head';
    head.appendChild(createEditorSectionTitle(`Project ${index + 1}`));
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'btn inline';
    removeButton.textContent = 'Remove';
    removeButton.addEventListener('click', () => {
      markDirty();
      state.draft.projects.splice(index, 1);
      renderProjectsEditor();
      renderResumePreview();
    });
    head.appendChild(removeButton);
    item.appendChild(head);

    const grid = document.createElement('div');
    grid.className = 'resume-form-grid';
    grid.appendChild(
      createInputLabel(
        'Name',
        createTextInput(row.name || '', (value) => {
          row.name = value;
          renderResumePreview();
        })
      )
    );
    grid.appendChild(
      createInputLabel(
        'URL',
        createTextInput(row.url || '', (value) => {
          row.url = value;
          renderResumePreview();
        })
      )
    );
    const descriptionLabel = createInputLabel(
      'Description',
      createTextArea(row.description || '', (value) => {
        row.description = value;
        renderResumePreview();
      }, 3)
    );
    descriptionLabel.classList.add('full');
    grid.appendChild(descriptionLabel);
    const highlightsLabel = createInputLabel(
      'Highlights (one per line)',
      createTextArea((row.highlights || []).join('\n'), (value) => {
        row.highlights = parseLineItems(value);
        renderResumePreview();
      }, 4)
    );
    highlightsLabel.classList.add('full');
    grid.appendChild(highlightsLabel);
    item.appendChild(grid);
    refs.projectsEditor.appendChild(item);
  });
}

function renderEducationEditor() {
  refs.educationEditor.innerHTML = '';
  const rows = state.draft.education || [];
  if (!rows.length) {
    refs.educationEditor.appendChild(emptyState('No education entries yet.'));
    return;
  }

  rows.forEach((row, index) => {
    const item = document.createElement('article');
    item.className = 'section-editor-item';

    const head = document.createElement('div');
    head.className = 'section-editor-head';
    head.appendChild(createEditorSectionTitle(`Education ${index + 1}`));
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'btn inline';
    removeButton.textContent = 'Remove';
    removeButton.addEventListener('click', () => {
      markDirty();
      state.draft.education.splice(index, 1);
      renderEducationEditor();
      renderResumePreview();
    });
    head.appendChild(removeButton);
    item.appendChild(head);

    const grid = document.createElement('div');
    grid.className = 'resume-form-grid';
    grid.appendChild(
      createInputLabel(
        'Institution',
        createTextInput(row.institution || '', (value) => {
          row.institution = value;
          renderResumePreview();
        })
      )
    );
    grid.appendChild(
      createInputLabel(
        'Degree',
        createTextInput(row.degree || '', (value) => {
          row.degree = value;
          renderResumePreview();
        })
      )
    );
    grid.appendChild(
      createInputLabel(
        'Start',
        createTextInput(row.startDate || '', (value) => {
          row.startDate = value;
          renderResumePreview();
        })
      )
    );
    grid.appendChild(
      createInputLabel(
        'End',
        createTextInput(row.endDate || '', (value) => {
          row.endDate = value;
          renderResumePreview();
        })
      )
    );
    const detailsLabel = createInputLabel(
      'Details (one per line)',
      createTextArea((row.details || []).join('\n'), (value) => {
        row.details = parseLineItems(value);
        renderResumePreview();
      }, 3)
    );
    detailsLabel.classList.add('full');
    grid.appendChild(detailsLabel);
    item.appendChild(grid);
    refs.educationEditor.appendChild(item);
  });
}

function renderResumePreview() {
  if (!state.draft) {
    refs.preview.textContent = 'No resume selected.';
    renderProfileMission();
    return;
  }

  syncDraftFromInputs();
  const draft = state.draft;
  const contactParts = [
    draft.location,
    draft.email,
    draft.phone,
    draft.website,
    draft.githubUrl,
    draft.linkedinUrl
  ].filter(Boolean);

  const experienceHtml = draft.experience
    .map((entry) => {
      const timeline = [entry.startDate, entry.endDate].filter(Boolean).join(' - ');
      const bullets = (entry.highlights || [])
        .map((point) => `<li>${escapeHtml(point)}</li>`)
        .join('');
      return `
        <article class="resume-entry">
          <div class="resume-entry-head">
            <div>
              <p class="resume-entry-title">${escapeHtml(entry.role || 'Role')} - ${escapeHtml(entry.company || 'Company')}</p>
              <p class="resume-entry-subtitle">${escapeHtml(entry.location || '')}</p>
            </div>
            <p class="resume-entry-date">${escapeHtml(timeline || '')}</p>
          </div>
          ${bullets ? `<ul class="resume-bullet-list">${bullets}</ul>` : ''}
        </article>
      `;
    })
    .join('');

  const projectsHtml = draft.projects
    .map((entry) => {
      const projectUrl = safeHttpUrl(entry.url);
      const bullets = (entry.highlights || [])
        .map((point) => `<li>${escapeHtml(point)}</li>`)
        .join('');
      return `
        <article class="resume-entry">
          <div class="resume-entry-head">
            <div>
              <p class="resume-entry-title">${escapeHtml(entry.name || 'Project')}</p>
              ${projectUrl ? `<p class="resume-entry-subtitle"><a class="text-link" href="${escapeHtml(projectUrl)}" target="_blank" rel="noopener">${escapeHtml(projectUrl)}</a></p>` : ''}
            </div>
          </div>
          ${entry.description ? `<p class="resume-entry-subtitle">${escapeHtml(entry.description)}</p>` : ''}
          ${bullets ? `<ul class="resume-bullet-list">${bullets}</ul>` : ''}
        </article>
      `;
    })
    .join('');

  const educationHtml = draft.education
    .map((entry) => {
      const timeline = [entry.startDate, entry.endDate].filter(Boolean).join(' - ');
      const details = (entry.details || [])
        .map((point) => `<li>${escapeHtml(point)}</li>`)
        .join('');
      return `
        <article class="resume-entry">
          <div class="resume-entry-head">
            <div>
              <p class="resume-entry-title">${escapeHtml(entry.degree || 'Degree')}</p>
              <p class="resume-entry-subtitle">${escapeHtml(entry.institution || 'Institution')}</p>
            </div>
            <p class="resume-entry-date">${escapeHtml(timeline || '')}</p>
          </div>
          ${details ? `<ul class="resume-bullet-list">${details}</ul>` : ''}
        </article>
      `;
    })
    .join('');

  refs.preview.innerHTML = `
    <article class="resume-document">
      <header class="resume-header">
        <h3 class="resume-name">${escapeHtml(draft.fullName || 'Your Name')}</h3>
        <p class="resume-role">${escapeHtml(draft.targetRole || 'Target Role')}</p>
        <p class="resume-contact">${contactParts.map((part) => escapeHtml(part)).join(' | ')}</p>
      </header>

      <section class="resume-section">
        <p class="resume-section-title">Summary</p>
        <p class="resume-summary">${escapeHtml(draft.summary || 'Add a role-specific summary that explains your strongest impact and technical focus.')}</p>
      </section>

      <section class="resume-section">
        <p class="resume-section-title">Skills</p>
        <div class="resume-chip-row">
          ${(draft.skills || []).length
            ? draft.skills.map((skill) => `<span class="resume-chip">${escapeHtml(skill)}</span>`).join('')
            : '<span class="resume-chip">No skills added yet</span>'}
        </div>
      </section>

      <section class="resume-section">
        <p class="resume-section-title">Experience</p>
        ${experienceHtml || '<p class="resume-summary">No experience entries yet.</p>'}
      </section>

      <section class="resume-section">
        <p class="resume-section-title">Projects</p>
        ${projectsHtml || '<p class="resume-summary">No project entries yet.</p>'}
      </section>

      <section class="resume-section">
        <p class="resume-section-title">Education</p>
        ${educationHtml || '<p class="resume-summary">No education entries yet.</p>'}
      </section>
    </article>
  `;

  renderProfileMission();
  renderProfileOpsInsights();
}

function loadDraftToEditor() {
  if (!state.draft) return;
  populateBaseInputs();
  renderExperienceEditor();
  renderProjectsEditor();
  renderEducationEditor();
  renderResumePreview();
}

function selectResume(id) {
  const resume = state.resumes.find((entry) => entry.id === id);
  if (!resume) return;
  state.selectedResumeId = resume.id;
  state.draft = normalizeResume(cloneResume(resume));
  state.dirty = false;
  renderStatus();
  renderResumeList();
  loadDraftToEditor();
}

function createNewResume() {
  state.selectedResumeId = null;
  state.draft = createBlankResume(state.context);
  state.dirty = true;
  renderStatus();
  renderResumeList();
  loadDraftToEditor();
}

function duplicateCurrentResume() {
  if (!state.draft) {
    createNewResume();
    return;
  }
  const copy = normalizeResume(cloneResume(state.draft));
  copy.id = null;
  copy.title = `${copy.title || 'Resume'} (Copy)`;
  state.selectedResumeId = null;
  state.draft = copy;
  state.dirty = true;
  renderStatus();
  renderResumeList();
  loadDraftToEditor();
}

async function deleteSelectedResume() {
  if (!state.selectedResumeId) return;
  const selected = state.resumes.find((resume) => resume.id === state.selectedResumeId);
  if (!selected) return;
  const confirmed = window.confirm(`Delete "${selected.title}"?`);
  if (!confirmed) return;
  try {
    await fetchJson(`/api/resumes/${selected.id}`, { method: 'DELETE' });
    state.selectedResumeId = null;
    await refresh();
  } catch (error) {
    alert(`Could not delete resume: ${error.message}`);
  }
}

function buildApiPayload() {
  syncDraftFromInputs();
  return {
    title: state.draft.title,
    fullName: state.draft.fullName,
    targetRole: state.draft.targetRole,
    location: state.draft.location,
    email: state.draft.email,
    phone: state.draft.phone,
    website: state.draft.website,
    githubUrl: state.draft.githubUrl,
    linkedinUrl: state.draft.linkedinUrl,
    summary: state.draft.summary,
    skills: state.draft.skills,
    experience: state.draft.experience,
    projects: state.draft.projects,
    education: state.draft.education,
    githubContext: state.draft.githubContext
  };
}

async function saveResume() {
  if (!state.draft) return;
  try {
    setButtonBusy(refs.saveResumeButton, true, 'Save Resume', 'Saving...');
    const payload = buildApiPayload();
    let response;
    if (state.selectedResumeId) {
      response = await fetchJson(`/api/resumes/${state.selectedResumeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      response = await fetchJson('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    if (response?.resume?.id) {
      state.selectedResumeId = response.resume.id;
    }
    state.dirty = false;
    await refresh();
  } catch (error) {
    alert(`Could not save resume: ${error.message}`);
  } finally {
    setButtonBusy(refs.saveResumeButton, false, 'Save Resume', 'Saving...');
  }
}

function bindEditorInteractions() {
  const baseInputs = [
    refs.titleInput,
    refs.fullNameInput,
    refs.targetRoleInput,
    refs.locationInput,
    refs.emailInput,
    refs.phoneInput,
    refs.websiteInput,
    refs.githubUrlInput,
    refs.linkedinUrlInput,
    refs.summaryInput,
    refs.skillsInput
  ];
  for (const input of baseInputs) {
    input?.addEventListener('input', () => {
      markDirty();
      renderResumePreview();
    });
  }

  refs.addExperienceButton?.addEventListener('click', () => {
    markDirty();
    state.draft.experience.push({
      company: '',
      role: '',
      startDate: '',
      endDate: '',
      location: '',
      highlights: []
    });
    renderExperienceEditor();
    renderResumePreview();
  });

  refs.addProjectButton?.addEventListener('click', () => {
    markDirty();
    state.draft.projects.push({
      name: '',
      url: '',
      description: '',
      highlights: []
    });
    renderProjectsEditor();
    renderResumePreview();
  });

  refs.addEducationButton?.addEventListener('click', () => {
    markDirty();
    state.draft.education.push({
      institution: '',
      degree: '',
      startDate: '',
      endDate: '',
      details: []
    });
    renderEducationEditor();
    renderResumePreview();
  });

  refs.saveResumeButton?.addEventListener('click', saveResume);
  refs.newResumeButton?.addEventListener('click', createNewResume);
  refs.duplicateResumeButton?.addEventListener('click', duplicateCurrentResume);
  refs.deleteResumeButton?.addEventListener('click', deleteSelectedResume);
  refs.form?.addEventListener('submit', (event) => {
    event.preventDefault();
    saveResume();
  });
}

async function refresh() {
  try {
    const [resumes, context] = await Promise.all([
      fetchJson('/api/resumes'),
      fetchJson('/api/profile/context')
    ]);
    state.resumes = resumes.map((resume) => normalizeResume(resume));
    state.context = context;

    const hasSelected = state.resumes.some((resume) => resume.id === state.selectedResumeId);
    if (!hasSelected) {
      state.selectedResumeId = state.resumes[0]?.id ?? null;
    }

    if (state.selectedResumeId) {
      const selected = state.resumes.find((resume) => resume.id === state.selectedResumeId);
      state.draft = normalizeResume(cloneResume(selected));
    } else {
      state.draft = createBlankResume(state.context);
    }
    state.dirty = false;

    renderStatus();
    renderMetrics();
    renderProfileOpsInsights();
    renderResumeList();
    renderContext();
    loadDraftToEditor();
    loadPreferences();
    initPreferenceListeners();
    initSettingsTabs();
  } catch (error) {
    refs.status.classList.add('status-danger');
    refs.status.textContent = `Profile refresh failed: ${error.message}`;
  }
}

// ========================================
// PREFERENCE MANAGEMENT
// ========================================

function loadPreferences() {
  const saved = localStorage.getItem('jobPreferences');
  if (saved) {
    state.preferences = JSON.parse(saved);
  }
  
  // Load Work Type preferences
  document.getElementById('pref-remote').checked = state.preferences.workType.includes('remote');
  document.getElementById('pref-hybrid').checked = state.preferences.workType.includes('hybrid');
  document.getElementById('pref-onsite').checked = state.preferences.workType.includes('onsite');
  
  // Load Job Type preferences
  document.getElementById('pref-fulltime').checked = state.preferences.jobTypes.includes('fulltime');
  document.getElementById('pref-contract').checked = state.preferences.jobTypes.includes('contract');
  document.getElementById('pref-parttime').checked = state.preferences.jobTypes.includes('parttime');
  document.getElementById('pref-freelance').checked = state.preferences.jobTypes.includes('freelance');
  
  // Load Role preferences
  document.getElementById('pref-eng').checked = state.preferences.roles.includes('engineering');
  document.getElementById('pref-design').checked = state.preferences.roles.includes('design');
  document.getElementById('pref-product').checked = state.preferences.roles.includes('product');
  document.getElementById('pref-data').checked = state.preferences.roles.includes('data');
  document.getElementById('pref-ops').checked = state.preferences.roles.includes('operations');
  document.getElementById('pref-sales').checked = state.preferences.roles.includes('sales');
  
  // Load Salary Range
  if (state.preferences.salaryMin) document.getElementById('salary-min').value = state.preferences.salaryMin;
  if (state.preferences.salaryMax) document.getElementById('salary-max').value = state.preferences.salaryMax;
  updateSalaryDisplay();
  
  // Load Skills
  if (state.preferences.skills.length > 0) {
    document.getElementById('pref-skills').value = state.preferences.skills.join(', ');
    renderSkillsTags();
  }
}

function initPreferenceListeners() {
  // Work Type
  ['pref-remote', 'pref-hybrid', 'pref-onsite'].forEach(id => {
    document.getElementById(id).addEventListener('change', savePreferences);
  });
  
  // Job Type
  ['pref-fulltime', 'pref-contract', 'pref-parttime', 'pref-freelance'].forEach(id => {
    document.getElementById(id).addEventListener('change', savePreferences);
  });
  
  // Roles
  ['pref-eng', 'pref-design', 'pref-product', 'pref-data', 'pref-ops', 'pref-sales'].forEach(id => {
    document.getElementById(id).addEventListener('change', savePreferences);
  });
  
  // Salary Range
  document.getElementById('salary-min').addEventListener('change', savePreferences);
  document.getElementById('salary-max').addEventListener('change', savePreferences);
  
  // Skills
  document.getElementById('pref-skills').addEventListener('blur', updateSkillsTags);
}

function savePreferences() {
  // Collect Work Type
  state.preferences.workType = [];
  if (document.getElementById('pref-remote').checked) state.preferences.workType.push('remote');
  if (document.getElementById('pref-hybrid').checked) state.preferences.workType.push('hybrid');
  if (document.getElementById('pref-onsite').checked) state.preferences.workType.push('onsite');
  
  // Collect Job Types
  state.preferences.jobTypes = [];
  if (document.getElementById('pref-fulltime').checked) state.preferences.jobTypes.push('fulltime');
  if (document.getElementById('pref-contract').checked) state.preferences.jobTypes.push('contract');
  if (document.getElementById('pref-parttime').checked) state.preferences.jobTypes.push('parttime');
  if (document.getElementById('pref-freelance').checked) state.preferences.jobTypes.push('freelance');
  
  // Collect Roles
  state.preferences.roles = [];
  if (document.getElementById('pref-eng').checked) state.preferences.roles.push('engineering');
  if (document.getElementById('pref-design').checked) state.preferences.roles.push('design');
  if (document.getElementById('pref-product').checked) state.preferences.roles.push('product');
  if (document.getElementById('pref-data').checked) state.preferences.roles.push('data');
  if (document.getElementById('pref-ops').checked) state.preferences.roles.push('operations');
  if (document.getElementById('pref-sales').checked) state.preferences.roles.push('sales');
  
  // Collect Salary
  const salaryMin = document.getElementById('salary-min').value;
  const salaryMax = document.getElementById('salary-max').value;
  state.preferences.salaryMin = salaryMin ? parseInt(salaryMin) : null;
  state.preferences.salaryMax = salaryMax ? parseInt(salaryMax) : null;
  
  // Save to localStorage
  localStorage.setItem('jobPreferences', JSON.stringify(state.preferences));
  
  // Update display
  updateSalaryDisplay();
  showSaveStatus();
}

function updateSalaryDisplay() {
  const min = state.preferences.salaryMin;
  const max = state.preferences.salaryMax;
  const display = document.querySelector('#salary-display');
  
  if (min || max) {
    const minStr = min ? `$${(min / 1000).toFixed(0)}K` : 'No min';
    const maxStr = max ? `$${(max / 1000).toFixed(0)}K` : 'No max';
    display.textContent = `${minStr} – ${maxStr}`;
  } else {
    display.textContent = 'No salary range set';
  }
}

function updateSkillsTags() {
  const input = document.getElementById('pref-skills').value;
  state.preferences.skills = input
    .split(',')
    .map(s => s.trim())
    .filter(s => s.length > 0);
  
  renderSkillsTags();
  savePreferences();
}

function renderSkillsTags() {
  const container = document.querySelector('#skills-tags');
  container.innerHTML = state.preferences.skills
    .map(skill => `
      <span class="preference-tag">
        ${skill}
        <span class="remove" onclick="removeSkill('${skill}')">✕</span>
      </span>
    `)
    .join('');
}

function removeSkill(skill) {
  state.preferences.skills = state.preferences.skills.filter(s => s !== skill);
  renderSkillsTags();
  document.getElementById('pref-skills').value = state.preferences.skills.join(', ');
  savePreferences();
}

function showSaveStatus() {
  const status = document.querySelector('#pref-save-status');
  status.textContent = '✓ Saving...';
  setTimeout(() => {
    status.textContent = '✓ Preferences auto-saved';
  }, 1500);
}

function initSettingsTabs() {
  const tabs = document.querySelectorAll('.settings-tab');
  const contents = document.querySelectorAll('.settings-tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.getAttribute('data-tab');
      
      // Update tab buttons
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      // Update content visibility
      contents.forEach(content => {
        content.classList.remove('active');
      });
      document.getElementById(tabName).classList.add('active');
    });
  });
}

bindGlobalActions();
bindEditorInteractions();
refresh();

initPremiumNavbar();

