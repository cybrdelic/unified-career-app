# 🎯 Unified Career OS

> A sophisticated command dashboard for managing your entire career operating system. Track applications, automate job matching, capture opportunities, and visualize your pipeline—all from one beautiful, intuitive interface.

[![Node.js](https://img.shields.io/badge/Node.js-18+-green)](https://nodejs.org/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Status](https://img.shields.io/badge/status-active-brightgreen)](README.md)

---

## ✨ Core Features

### 🎯 Dashboard Command Center
- **Real-time Overview**: See everything happening across your career pipeline at a glance
- **Interactive Analytics**: 6 advanced data visualization charts with deep-dive breakdowns
  - **Pipeline Momentum**: Stage-by-stage application flow with conversion rates
  - **Automation Health**: Reliability scoring with MTBF/MTTF metrics
  - **Profile Readiness**: Completion tracking (Resume, About, Skills, Preferences)
  - **Job Source Distribution**: Pie chart showing where opportunities come from
  - **Application Timeline**: 30-day trends with velocity analysis
  - **Response Metrics**: Funnel conversion (Apps → Screen → Interview → Offer)
- **Smart Alerts**: Risk indicators, opportunities, and warnings with actionable insights
- **Next Steps Queue**: AI-prioritized action items based on your pipeline status (6-tier system)
- **Automation Runs**: Monitor job-matching automation with success/failure tracking

### 🔍 Pipeline Management
- Track applications across: Applied → Screened → Interview → Offer
- Visualize pipeline momentum and conversion rates
- Rich application cards with context and notes
- Timeline management and status tracking

### 📝 Smart Capture
- One-click form capture from job postings (powered by userscript)
- Auto-extraction of job details and requirements
- Draft management with batch operations
- Quick convert-to-application workflow

### ⚙️ Intelligent Automation
- Automated job matching across **6 premium job sources**
- Scheduled profile-based outreach
- Automation run history with detailed tracking
- MTBF (Mean Time Between Failures) monitoring
- Run status: Success, Partial, Failed with error logging

### 👤 Profile Management
- Resume editor with live preview
- Job preferences and match scoring (70%+ threshold)
- Skills and experience tracking
- Automation profile configuration
- Profile completion metrics

### 🎨 Premium UI/UX (White Lab Aesthetic)
- **Design Philosophy**: Clean, minimal, professional—like a premium SaaS
- **Glass morphism**: Frosted glass panels with backdrop blur
- **Native App Feel**: Smooth transitions, micro-interactions, focus states
- **Responsive Layout**: Viewport-based, proper overflow handling
- **Interactive Charts**: SVG-based visualizations with hover effects & deep-dive modals
- **Dropdown Menus**: Native-like modal interface for alerts and actions (ESC to close)
- **Accessibility**: Keyboard navigation, focus-visible states, ARIA labels

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18+
- **npm** or **yarn**

### Installation

```bash
# Clone repository
git clone https://github.com/yourusername/unified-career-app.git
cd unified-career-app

# Install dependencies
npm install

# Start development server
npm start
```

Application available at `http://localhost:3000`

---

## 📁 Project Structure

```
unified-career-app/
├── public/
│   ├── index.html              # Landing page
│   ├── dashboard.html          # Command dashboard
│   ├── pipeline.html           # Application pipeline
│   ├── capture.html            # Opportunity capture
│   ├── automation.html         # Automation management
│   ├── profile.html            # User profile & preferences
│   ├── docs.html               # Documentation
│   ├── styles-lab.css          # Premium design system (white lab)
│   └── scripts/
│       ├── dashboard.js        # Dashboard & 6 advanced charts
│       ├── pipeline.js         # Pipeline management
│       ├── capture.js          # Form capture UI
│       ├── automation.js       # Automation control
│       ├── profile.js          # Profile management
│       ├── shared.js           # Shared utilities & premium navbar
│       └── tinder.js           # Job matching tinder-style UI
├── src/
│   ├── server.js               # Express server
│   ├── db.js                   # Database layer
│   ├── schema.sql              # SQLite schema
│   ├── job-sources.js          # 6 job board integrations
│   └── import-legacy.js        # Data migration utilities
├── data/
│   └── career.db               # SQLite database (git-ignored)
├── .gitignore
├── README.md
└── package.json
```

---

## 📊 Advanced Analytics Dashboard

### 6 Interactive Charts with Deep-Dive Modals

#### 1. **Pipeline Momentum** 📈
```
Applied → Screened → Interview → Offer
Shows: Stage counts, conversion rate, avg time to offer
Click to see: Drop-off analysis, success rate insights
```

#### 2. **Automation Health** 🏥
```
Shows: Success/Partial/Failed run breakdown
Metrics: Health score, MTBF, MTTF
Click to see: Run history, status details, recommendations
```

#### 3. **Profile Readiness** ✅
```
Tracks: Resume, About, Skills, Preferences completion %
Visual: Progress bars with gradient fill
Click to see: Detailed completion by section
```

#### 4. **Job Source Distribution** 🌍
```
Sources: LinkedIn, Indeed, Referral, Company
Visual: Pie chart with interactive segments
Click to see: Job count by source, expansion opportunities
```

#### 5. **Application Timeline** 📅
```
Period: Last 30 days
Shows: Daily application count bars
Metrics: Total applications, average per day
Click to see: Trend analysis, velocity patterns
```

#### 6. **Response Metrics Funnel** 🎯
```
Funnel: Applications → Screenings → Interviews → Offers
Visual: Decreasing width funnel chart
Shows: Conversion % at each stage, drop-off analysis
```

### Smart Alert System
- **⚠️ Risk** (Bold Risk): Failed automation, stale leads, pending backlogs
- **✨ Opportunity** (Gold Opportunity): High-signal jobs (70%+ match), fresh captures
- **🔔 Warning** (Info Warning): Setup tasks, profile gaps, expansion opportunities

### Next Steps Queue (6-Tier Priority)
```
URGENT BLOCKERS (0-15)      → Failed automation, upcoming deadlines
HIGH-VALUE (20-35)          → Promote top jobs, convert forms
PIPELINE MAINTENANCE (40-65) → Follow-up on stale leads
PROFILE & READINESS (70-90)  → Complete profile sections
AUTOMATION SETUP (100+)      → Configure profiles
STRATEGIC GROWTH (120+)      → Expand job sources
```

---

## 🌐 Job Board Integrations (6 Sources)

The app automatically fetches from:

| Source | Type | Coverage | Freshness |
|--------|------|----------|-----------|
| **Remotive** | API | Remote jobs | Real-time |
| **Arbeitnow** | API | Tech jobs | Hourly |
| **WeWorkRemotely** | RSS | Remote roles | Daily |
| **RemoteOK** | API | Large aggregator | Real-time |
| **Himalayas** | API | Curated tech | Daily |
| **JustRemote** | API | Remote-only | Real-time |

**Safety Features:**
- 3-second delays between API calls
- Exponential backoff on rate limits
- Minimum 2-hour interval enforcement
- Automatic error recovery

---

## 🎨 Design System

### White Lab Aesthetic
```css
--surface-0:       #ffffff    /* Primary background */
--ink-900:         #0f1419    /* Primary text */
--blue-500:        #0969da    /* Accent primary */
--cyan-500:        #0ea5e9    /* Accent secondary */
--line-300:        #e1e4e8    /* Borders */
```

### Shadow Hierarchy
- `--shadow-xs`: Micro buttons/chips
- `--shadow-sm`: Cards and panels
- `--shadow-md`: Dropdowns and tooltips
- `--shadow-lg`: Hover states and lifts
- `--shadow-xl`: Modal backdrops

### Typography
- **UI**: IBM Plex Sans (system-first, readable)
- **Code**: IBM Plex Mono (consistent, monospaced)

### Interactive States
- **Default**: Base color with subtle shadow
- **Hover**: -1px translateY lift, enhanced brightness
- **Active**: No lift, reduced shadow
- **Focus**: Focus-visible outline, strong visual feedback

---

## 💾 Data Model

### Key Tables

**applications**
```javascript
{
  id, title, company, role, status,
  applied_at, updated_at, notes, salary_min, salary_max, match_score
}
```

**jobs**
```javascript
{
  id, title, company, source,
  status, match_score, url, salary_min, salary_max,
  fetched_at, expires_at
}
```

**automation_runs**
```javascript
{
  id, profile, status, started_at,
  completed_at, runs_count, errors, last_error
}
```

**drafts**
```javascript
{
  id, source_url, job_title, company,
  created_at, converted_at, source_page, metadata
}
```

---

## 🛠️ Development

### Starting the Server
```bash
npm start
```

Runs on `http://localhost:3000` with auto-reload

### Database
- **File**: `data/career.db` (git-ignored)
- **Schema**: `src/schema.sql`
- **Auto-init**: Table creation on first run
- **Backup**: Copy `career.db` to backup

### Building Features
1. Add HTML in `public/[page].html`
2. Add styles in `public/styles-lab.css`
3. Add logic in `public/scripts/[page].js`
4. Use `fetchJson()` from `shared.js` for API calls
5. Use database functions from `src/db.js`

### Code Patterns
```javascript
// Fetch data
const data = await fetchJson('/api/endpoint');

// Update DOM
refs.element.innerHTML = data.html;

// Handle events
element.addEventListener('click', (e) => {
  e.stopPropagation();
  showChartDetails('Title', htmlContent);
});
```

---

## 🔐 Privacy & Local-First Design

✅ **All data stored locally** in SQLite
✅ **No cloud sync** (intentional privacy-first)
✅ **No analytics or tracking** (zero telemetry)
✅ **No API keys required** (self-hosted)
✅ **Shareable database** (copy `career.db` to backup)

---

## 📦 Tech Stack

- **Backend**: Node.js + Express
- **Database**: SQLite3
- **Frontend**: Vanilla JS (no frameworks)
- **Styling**: CSS3 with custom properties
- **Charts**: SVG + DOM (no heavy libraries)

---

## 🚀 Roadmap

### Phase 2: Smart AI
- [ ] Resume optimization suggestions
- [ ] Improved job match scoring
- [ ] Automated outreach templates
- [ ] Interview question suggestions

### Phase 3: Integrations
- [ ] LinkedIn OAuth + direct posting
- [ ] Email notification system
- [ ] Calendar sync (Google, Outlook)
- [ ] Slack status integration

### Phase 4: Advanced Analytics
- [ ] Historical trend analysis
- [ ] Salary trend tracking by company/role
- [ ] Industry benchmarking
- [ ] Peer success story repository

### Phase 5: Collaboration
- [ ] Interview feedback sharing
- [ ] Mentor matching
- [ ] Team career dashboards
- [ ] Success story templates

---

## 📝 License

MIT License - See LICENSE file for details

---

## ❓ FAQ

**Q: Where is my data stored?**
A: Everything in `data/career.db` - local SQLite. No cloud, no tracking.

**Q: Can I export or backup my data?**
A: Yes - just copy `career.db` or export to JSON via API.

**Q: Can I reset everything?**
A: Delete `data/career.db` - database reinitializes on next start.

**Q: Is this app offline-capable?**
A: Yes! Everything works offline after initial page load. Database is local.

**Q: How do I add a new job source?**
A: Add integration in `src/job-sources.js` + add row to schema.

---

## 🙏 Credits

**Design Inspiration**: Premium SaaS dashboards, Apple interfaces, modern career tools

**Built with**: Node.js, SQLite, Vanilla JS, and attention to detail ❤️

---

<div align="center">

### 🌟 Built for Career Excellence

*Your complete operating system for navigating and mastering your career journey*

[Get Started](#quick-start) • [Dashboard Guide](#advanced-analytics-dashboard) • [API Docs](src/server.js)

</div>
- Smart relevance filtering (45+ score threshold)

## Quick Start

1. Install dependencies:
   `npm install`
2. Import legacy data:
   `npm run import:legacy`
3. Start the app:
   `npm start`
4. Open:
   `http://localhost:3580`

## Userscript (Draft Capture)

1. Start the app (`npm start`)
2. Install script in Tampermonkey:
   `http://localhost:3580/userscript/unified-capture.user.js`
3. Visit job application forms
4. Draft fields are auto-saved and auto-restored
5. Captured drafts appear in the Unified Career App UI

If your app runs on a different port, set in browser console:
`localStorage.setItem('uca_api_base', 'http://localhost:YOUR_PORT')`

## Scripts

- `npm run dev`: watch mode server
- `npm start`: run server
- `npm run import:legacy`: import from both legacy apps
- `npm run reset`: wipe unified tables and re-import

## Automation Profiles

- `quick`: imports latest legacy data into unified DB
- `full`: runs end-to-end pipeline
  1. Jarvis project discovery sync
  2. Jarvis analysis
  3. Jarvis jobs scan
  4. JJUGG email ingest (best effort)
  5. Unified DB import

You can run automation from the UI or through the API.

## Automation Scheduling (Optional)

**⚠️ API Rate Limiting Notice**: Job boards update 1-3 times daily. Running too frequently may result in rate limiting or IP bans.

**Recommended intervals:**
- `AUTOMATION_INTERVAL_MINUTES=480` (every 8 hours, 3x/day) - **Recommended**
- `AUTOMATION_INTERVAL_MINUTES=720` (every 12 hours, 2x/day) - Conservative
- `AUTOMATION_INTERVAL_MINUTES=1440` (once daily) - Very safe

**Built-in protections:**
- 3-second delay between each job board API
- Exponential backoff on rate limits (429 errors)
- Automatic retry on server errors
- Only jobs scoring 45+ are saved

Optional env vars:
- `AUTOMATION_INTERVAL_MINUTES=480` (default: disabled)
- `AUTOMATION_RUN_ON_START=true` (default: false)

## API

- `GET /api/summary`
- `GET /api/applications`
- `POST /api/applications`
- `PATCH /api/applications/:id`
- `GET /api/jobs`
- `GET /api/projects`
- `GET /api/events`
- `POST /api/import-legacy`
- `GET /api/automation/status`
- `GET /api/automation/history`
- `POST /api/automation/run`
- `GET /api/profile/context`
- `GET /api/resumes`
- `GET /api/resumes/:id`
- `POST /api/resumes`
- `PUT /api/resumes/:id`
- `DELETE /api/resumes/:id`
- `GET /api/docs`
- `GET /api/docs/:slug`
- `GET /api/capture/drafts`
- `GET /api/capture/draft`
- `POST /api/capture/draft`
- `POST /api/capture/event`
- `POST /api/capture/create-application`
