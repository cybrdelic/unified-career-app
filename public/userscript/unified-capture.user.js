// ==UserScript==
// @name         Unified Career Form Capture
// @namespace    https://unified-career.local
// @version      1.0.0
// @description  Auto-save and auto-fill job application drafts into Unified Career App
// @author       Unified Career App
// @match        *://*/*
// @grant        GM_xmlhttpRequest
// @grant        GM_notification
// @connect      localhost
// @connect      127.0.0.1
// ==/UserScript==

(function () {
  'use strict';

  const API_BASE = localStorage.getItem('uca_api_base') || 'http://localhost:3580';
  const SAVE_DEBOUNCE_MS = 1200;
  const MAX_FIELD_LENGTH = 4000;
  const MIN_FIELDS_FOR_TRACKING = 3;

  const trackedForms = new WeakSet();

  function safeNotify(title, text) {
    try {
      GM_notification({ title, text, timeout: 2000 });
    } catch {
      // Ignore if notifications are unavailable.
    }
  }

  function hashString(value) {
    let hash = 0;
    const input = String(value || '');
    for (let i = 0; i < input.length; i += 1) {
      hash = (hash << 5) - hash + input.charCodeAt(i);
      hash |= 0;
    }
    return `h${Math.abs(hash)}`;
  }

  function request(method, path, payload) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method,
        url: `${API_BASE}${path}`,
        headers: { 'Content-Type': 'application/json' },
        data: payload ? JSON.stringify(payload) : undefined,
        onload: (response) => {
          const status = response.status || 0;
          if (status < 200 || status >= 300) {
            reject(new Error(`HTTP ${status}`));
            return;
          }

          try {
            resolve(response.responseText ? JSON.parse(response.responseText) : {});
          } catch {
            resolve({});
          }
        },
        onerror: () => reject(new Error('Request failed')),
        ontimeout: () => reject(new Error('Request timed out'))
      });
    });
  }

  function findPageTitleHint() {
    const h1 = document.querySelector('h1');
    if (h1 && h1.textContent && h1.textContent.trim()) {
      return h1.textContent.trim().slice(0, 250);
    }
    return document.title ? document.title.slice(0, 250) : '';
  }

  function findCompanyHint() {
    const candidates = [
      document.querySelector('[data-company]'),
      document.querySelector('.company'),
      document.querySelector('[class*="company"]'),
      document.querySelector('meta[property="og:site_name"]')
    ];

    for (const node of candidates) {
      if (!node) continue;
      const content = node.getAttribute?.('content') || node.textContent;
      if (content && content.trim().length > 1) {
        return content.trim().slice(0, 250);
      }
    }

    const hostPart = location.hostname.split('.')[0] || '';
    return hostPart ? hostPart.slice(0, 250) : '';
  }

  function findRoleHint() {
    const heading = document.querySelector('h1, h2');
    if (heading && heading.textContent) {
      return heading.textContent.trim().slice(0, 250);
    }
    return '';
  }

  function shouldTrackField(element) {
    if (!element || element.disabled) return false;
    const tag = element.tagName.toLowerCase();
    if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') return false;

    if (tag === 'input') {
      const type = (element.type || 'text').toLowerCase();
      if (type === 'password' || type === 'file' || type === 'hidden') return false;
    }

    return true;
  }

  function fieldDescriptor(element, index) {
    const name = element.name || '';
    const id = element.id || '';
    const placeholder = element.getAttribute('placeholder') || '';
    const label = element.getAttribute('aria-label') || '';
    const type = (element.type || element.tagName || 'field').toLowerCase();
    const base = name || id || placeholder || label || `${type}_${index}`;
    return `f_${base.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_\-.]/g, '').slice(0, 80)}`;
  }

  function normalizeFieldValue(value) {
    if (typeof value !== 'string') return value;
    return value.slice(0, MAX_FIELD_LENGTH);
  }

  function readFieldValue(element) {
    const tag = element.tagName.toLowerCase();
    const type = (element.type || '').toLowerCase();

    if (tag === 'select') {
      return normalizeFieldValue(element.value || '');
    }

    if (type === 'checkbox') {
      return !!element.checked;
    }

    if (type === 'radio') {
      return element.checked ? normalizeFieldValue(element.value || 'on') : null;
    }

    return normalizeFieldValue(element.value || '');
  }

  function applyFieldValue(element, value) {
    if (value === undefined || value === null) return;

    const tag = element.tagName.toLowerCase();
    const type = (element.type || '').toLowerCase();

    if (type === 'checkbox') {
      element.checked = Boolean(value);
    } else if (type === 'radio') {
      element.checked = String(value) === String(element.value || 'on');
    } else if (tag === 'select' || tag === 'textarea' || tag === 'input') {
      element.value = String(value);
    }

    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function getTrackableFields(form) {
    return Array.from(form.querySelectorAll('input, textarea, select')).filter(shouldTrackField);
  }

  function buildFormKey(form, formIndex) {
    const fields = getTrackableFields(form);
    const signature = fields
      .map((field, index) => fieldDescriptor(field, index))
      .join('|')
      .slice(0, 500);
    const hash = hashString(signature);
    return `${location.hostname}${location.pathname}::${formIndex}::${hash}`;
  }

  function localDraftKey(formKey) {
    return `uca_capture_draft_${formKey}`;
  }

  function collectDraft(form, formKey) {
    const fields = getTrackableFields(form);
    const draftFields = {};

    fields.forEach((field, index) => {
      const key = fieldDescriptor(field, index);
      const value = readFieldValue(field);
      if (value === null) return;
      draftFields[key] = value;
    });

    const pageContext = {
      title: document.title,
      roleName: findRoleHint(),
      companyName: findCompanyHint(),
      hostname: location.hostname,
      path: location.pathname
    };

    return {
      formKey,
      sourceUrl: location.href,
      pageTitle: findPageTitleHint(),
      companyHint: pageContext.companyName,
      roleHint: pageContext.roleName,
      fields: draftFields,
      pageContext
    };
  }

  function saveLocalDraft(formKey, draft) {
    try {
      localStorage.setItem(
        localDraftKey(formKey),
        JSON.stringify({ draft, savedAt: new Date().toISOString() })
      );
    } catch {
      // Ignore storage failures.
    }
  }

  function loadLocalDraft(formKey) {
    try {
      const raw = localStorage.getItem(localDraftKey(formKey));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.draft || null;
    } catch {
      return null;
    }
  }

  function attachStatusBadge(form) {
    const badge = document.createElement('div');
    badge.style.cssText = [
      'font-size:12px',
      'color:#0ea5e9',
      'margin:6px 0',
      'font-family:Arial,sans-serif'
    ].join(';');
    badge.textContent = 'Unified Capture: ready';
    form.prepend(badge);
    return badge;
  }

  async function hydrateFormFromDraft(form, formKey, badge) {
    let draft = loadLocalDraft(formKey);

    try {
      const response = await request(
        'GET',
        `/api/capture/draft?formKey=${encodeURIComponent(formKey)}&sourceUrl=${encodeURIComponent(location.href)}`
      );
      const remoteDraft = response?.draft || null;
      if (remoteDraft && remoteDraft.fields) {
        draft = {
          formKey: remoteDraft.formKey,
          fields: remoteDraft.fields
        };
      }
    } catch {
      // Ignore remote read errors, local draft fallback stays in place.
    }

    if (!draft || !draft.fields) return;

    const fields = getTrackableFields(form);
    fields.forEach((field, index) => {
      const key = fieldDescriptor(field, index);
      const value = draft.fields[key];
      applyFieldValue(field, value);
    });

    badge.textContent = 'Unified Capture: draft restored';
    safeNotify('Unified Capture', 'Draft restored on this form');

    request('POST', '/api/capture/event', {
      eventType: 'draft_loaded',
      formKey,
      sourceUrl: location.href,
      payload: { restored: true }
    }).catch(() => {});
  }

  function setupFormTracking(form, formIndex) {
    const fields = getTrackableFields(form);
    if (fields.length < MIN_FIELDS_FOR_TRACKING) return;
    if (trackedForms.has(form)) return;
    trackedForms.add(form);

    const formKey = buildFormKey(form, formIndex);
    const badge = attachStatusBadge(form);
    let saveTimer = null;

    const flushDraft = (reason) => {
      const draft = collectDraft(form, formKey);
      saveLocalDraft(formKey, draft);
      badge.textContent = 'Unified Capture: saved locally';

      request('POST', '/api/capture/draft', draft)
        .then(() => {
          badge.textContent = 'Unified Capture: saved';
        })
        .catch(() => {
          badge.textContent = 'Unified Capture: server offline (local only)';
        });

      request('POST', '/api/capture/event', {
        eventType: 'draft_saved',
        formKey,
        sourceUrl: location.href,
        payload: { reason, fieldCount: Object.keys(draft.fields || {}).length }
      }).catch(() => {});
    };

    const scheduleSave = (reason) => {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => flushDraft(reason), SAVE_DEBOUNCE_MS);
    };

    form.addEventListener('input', () => scheduleSave('input'));
    form.addEventListener('change', () => scheduleSave('change'));
    form.addEventListener('submit', () => {
      flushDraft('submit');
      request('POST', '/api/capture/event', {
        eventType: 'form_submitted',
        formKey,
        sourceUrl: location.href,
        payload: { submittedAt: new Date().toISOString() }
      }).catch(() => {});
    });

    hydrateFormFromDraft(form, formKey, badge).catch(() => {});
  }

  function scanForms() {
    const forms = Array.from(document.querySelectorAll('form'));
    forms.forEach((form, index) => setupFormTracking(form, index));
  }

  scanForms();

  const observer = new MutationObserver(() => {
    scanForms();
  });
  observer.observe(document.documentElement, { subtree: true, childList: true });
})();
