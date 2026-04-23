export function registerProfileResumeRoutes({
  app,
  db,
  parseJson,
  clipOptional,
  sanitizeStringArray
}) {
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
  const selectTopSkills = db.prepare(`
    SELECT name, category, proficiency, last_seen_at
    FROM skills
    ORDER BY datetime(last_seen_at) DESC
    LIMIT 60
  `);
  const selectTopProjects = db.prepare(`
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
  `);
  const selectRoleSignals = db.prepare(`
    SELECT role, COUNT(*) AS count
    FROM applications
    GROUP BY role
    ORDER BY count DESC, role ASC
    LIMIT 16
  `);
  const selectCompanySignals = db.prepare(`
    SELECT c.name AS company_name, COUNT(*) AS count
    FROM applications a
    JOIN companies c ON c.id = a.company_id
    GROUP BY c.name
    ORDER BY count DESC, c.name ASC
    LIMIT 16
  `);

  function parseArrayInput(value, fallback = []) {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
      const parsed = parseJson(value, fallback);
      return Array.isArray(parsed) ? parsed : fallback;
    }
    return fallback;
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
    const text = String(value || '');
    const match = text.match(/https?:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/i);
    return match ? match[0] : null;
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
    const topSkills = selectTopSkills.all().map((row) => ({
      name: row.name,
      category: row.category || null,
      proficiency: row.proficiency || null,
      lastSeenAt: row.last_seen_at
    }));

    const topProjects = selectTopProjects.all().map((row) => ({
      name: row.name,
      path: row.path || null,
      score: row.score != null ? Number(row.score) : null,
      tier: row.tier || null,
      lastCommitAt: row.last_commit_at || null,
      analysisNotes: row.analysis_notes || null,
      githubUrl: extractGithubUrl(row.path) || extractGithubUrl(row.analysis_notes)
    }));

    const roleSignals = selectRoleSignals
      .all()
      .map((row) => ({ role: row.role, count: Number(row.count || 0) }));

    const companySignals = selectCompanySignals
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
}
