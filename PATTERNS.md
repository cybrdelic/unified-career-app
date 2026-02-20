# Familiar UI/UX Patterns Guide

This document explains how to use the familiar, award-winning UI/UX patterns implemented in the application. These patterns are familiar from popular apps like VS Code, GitHub, Linear, Figma, and Slack.

## 🎯 Quick Reference

| Pattern | Trigger | Usage |
|---------|---------|-------|
| **Command Palette** | `Cmd+K` or `Ctrl+K` | Search and navigate to any page or action |
| **Status Badges** | HTML classes | Show job status, states, and indicators |
| **Loading States** | HTML classes | Display skeleton loaders and spinners |
| **Card Patterns** | HTML classes | Interactive elevated cards with hover effects |
| **Button States** | CSS | Native hover/focus/active feedback |
| **Tooltips** | HTML attribute | Contextual help on hover |

---

## 1. Command Palette (Cmd+K)

The command palette is the primary navigation pattern. Press `Cmd+K` (Mac) or `Ctrl+K` (Windows/Linux) to open it.

### Features:
- **Quick navigation** to any page in the application
- **Search** across all commands
- **Keyboard navigation** with arrow keys, Enter to select
- **Visual feedback** with hover and selected states
- **Shortcuts** displayed for each command

### Available Commands:
- Dashboard (`⌘D`)
- Pipeline (`⌘P`)
- Capture (`⌘C`)
- Automation (`⌘A`)
- Profile (`⌘U`)
- Documentation (`⌘H`)
- Tinder (`⌘T`)
- Refresh Page (`⌘R`)
- Toggle Theme (`⌘\`)

### How It Works:
```javascript
// Automatically initialized on page load
// Just press Cmd+K or Ctrl+K to use
```

---

## 2. Status Badges

Show status, state, and categorical information with color-coded badges.

### HTML Usage:

```html
<!-- Default Badge -->
<span class="badge badge-default">Draft</span>

<!-- Primary/Info Badge -->
<span class="badge badge-primary">Active</span>

<!-- Success Badge -->
<span class="badge badge-success">Completed</span>

<!-- Warning Badge -->
<span class="badge badge-warning">Pending Review</span>

<!-- Danger/Error Badge -->
<span class="badge badge-danger">Failed</span>

<!-- Pulsing Badge (for attention) -->
<span class="badge badge-primary badge-pulse">Processing</span>
```

### CSS Classes:
- `.badge` - Base container
- `.badge-default` - Gray/neutral
- `.badge-primary` - Blue, for primary actions/info
- `.badge-success` - Green, for successful states
- `.badge-warning` - Amber, for warnings
- `.badge-danger` - Red, for errors/failures
- `.badge-pulse` - Optional animation for attention

### Example Use Cases:
- Job application status (pending, reviewing, accepted, rejected)
- Task states (draft, published, archived)
- Priority levels (low, medium, high)

---

## 3. Loading States

Display loading feedback with skeleton loaders and spinners while content is fetching.

### Skeleton Loaders:

```html
<!-- Text Skeleton -->
<div class="skeleton skeleton-text"></div>

<!-- Box/Card Skeleton -->
<div class="skeleton skeleton-box"></div>

<!-- Avatar Skeleton -->
<div class="skeleton skeleton-avatar"></div>
```

### Spinner:

```html
<!-- Inline Spinner -->
<div class="spinner"></div>

<!-- In a Button -->
<button>
  <span class="spinner"></span> Loading...
</button>
```

### Example: Card with Loading State
```html
<div class="card">
  <div class="card-header">
    <div class="skeleton skeleton-text" style="width: 60%; height: 20px;"></div>
  </div>
  <div class="card-body">
    <div class="skeleton skeleton-text" style="width: 100%;"></div>
    <div class="skeleton skeleton-text" style="width: 90%;"></div>
    <div class="skeleton skeleton-box"></div>
  </div>
</div>
```

---

## 4. Empty States

Show helpful empty states when no data is available.

### HTML Usage:

```html
<div class="empty-state">
  <div class="empty-state-icon">📋</div>
  <div class="empty-state-title">No jobs found</div>
  <div class="empty-state-copy">
    Start by creating a new job application or import from another source.
  </div>
  <button class="btn btn-primary" onclick="createNewJob()">Create Job</button>
</div>
```

### CSS Classes:
- `.empty-state` - Container
- `.empty-state-icon` - Large emoji/icon (64px)
- `.empty-state-title` - Main heading
- `.empty-state-copy` - Description text
- Add button for action

---

## 5. Premium Card Patterns

Interactive cards with elevation, hover effects, and active states.

### Basic Card:

```html
<div class="card">
  <div class="card-header">
    <div class="card-title">Card Title</div>
  </div>
  <div class="card-body">
    <p>Card content goes here</p>
  </div>
  <div class="card-footer">
    <button class="btn btn-secondary">Cancel</button>
    <button class="btn btn-primary">Save</button>
  </div>
</div>
```

### Interactive/Selectable Card:

```html
<div class="card card-interactive" onclick="selectCard(this)">
  <div class="card-header">
    <div class="card-title">Job Listing</div>
  </div>
  <div class="card-body">
    <p>Click to select this job</p>
  </div>
</div>
```

### CSS Classes:
- `.card` - Base container with border and shadow
- `.card:hover` - Automatic hover effects (lift, shadow, border)
- `.card-interactive` - Makes card clickable
- `.card-interactive.active` - Highlight when selected
- `.card-header` - Title area with gradient
- `.card-body` - Main content area
- `.card-footer` - Action buttons area

### Card Header with Actions:

```html
<div class="card">
  <div class="card-header">
    <div class="card-title">Job Title</div>
    <div style="display: flex; gap: 8px;">
      <button class="btn-icon" title="Edit">✏️</button>
      <button class="btn-icon" title="Delete">🗑️</button>
    </div>
  </div>
  <div class="card-body">Content</div>
</div>
```

---

## 6. Button States & Interactions

Buttons include automatic hover, focus, and active state feedback.

### HTML Usage:

```html
<!-- Primary Button -->
<button class="btn btn-primary">Primary Action</button>

<!-- Secondary Button -->
<button class="btn btn-secondary">Secondary</button>

<!-- Disabled Button -->
<button disabled>Disabled</button>

<!-- With Icon/Spinner -->
<button class="btn btn-primary">
  <span class="spinner"></span> Processing...
</button>
```

### Automatic Behavior:
- **Hover** - Lifts (translateY -1px) with soft shadow
- **Active** - Returns to baseline with subtle shadow
- **Focus** - Shows 2px blue outline
- **Disabled** - 50% opacity, cursor: not-allowed

---

## 7. Tooltips

Provide contextual help with hover tooltips.

### HTML Usage:

```html
<!-- Simple Tooltip -->
<button class="tooltip" data-tooltip="Refresh the page">
  🔄 Refresh
</button>

<!-- On Icon -->
<span class="tooltip" data-tooltip="This is required">
  <span style="color: var(--danger-500); cursor: help;">*</span>
</span>

<!-- Complex Tooltip with HTML -->
<div class="tooltip" data-tooltip="Press Cmd+K to open command palette">
  <strong>Need help?</strong>
</div>
```

### CSS Classes:
- `.tooltip` - Container
- `data-tooltip="text"` - Tooltip content attribute

### Behavior:
- Appears on hover
- Positioned above element
- Black background with white text
- Small arrow pointing to element
- Smooth fade-in (200ms)

---

## 8. Focus Visible & Accessibility

All interactive elements support proper focus states for keyboard navigation.

### Automatic Behavior:
- **2px blue outline** on focused elements
- **2px outline-offset** for better visibility
- Works on buttons, inputs, links, and custom elements
- Follows WCAG accessibility guidelines

### Custom Focus:

```html
<!-- Element supports focus-visible -->
<input type="text" placeholder="Focus me with Tab key" />

<!-- Custom element -->
<div role="button" tabindex="0" class="custom-btn">Click or Tab</div>
```

---

## 9. Input Focus Feedback

Text inputs show visual feedback on focus.

### HTML Usage:

```html
<input 
  type="text" 
  placeholder="Start typing..."
  class="input-field"
/>

<textarea placeholder="Multi-line input" class="input-field"></textarea>

<select class="input-field">
  <option>Select an option</option>
</select>
```

### Automatic Behavior:
- **Border color** changes to blue
- **Soft blue glow** around input (box-shadow)
- **Cursor** shows inside
- **Smooth transition** (150ms)

---

## 10. Link Focus States

Links get proper focus feedback for keyboard navigation.

### HTML Usage:

```html
<a href="/dashboard">Click me or Tab to me</a>
```

### Automatic Behavior:
- **2px blue outline** on focus
- **2px outline-offset** for spacing
- **Light border-radius** to match aesthetic

---

## Pattern Best Practices

### ✅ Do:
- Use command palette for primary navigation
- Use badges for status information
- Show loading states during data fetches
- Use cards for content grouping
- Provide tooltips for complex features
- Test with keyboard (Tab + Enter)

### ❌ Don't:
- Use wrong badge color (danger for info)
- Forget loading states during network requests
- Make cards look clickable if they aren't interactive
- Hide important actions behind hover-only states
- Override focus styles (keep outline)

---

## CSS Variables

All patterns use these white lab design variables:

```css
/* Colors */
--surface-900: #ffffff
--surface-850: #fafbfc
--surface-800: #f5f7fa
--line-700: #e1e4e8
--ink-100: #0f1419
--ink-200: #24292f
--ink-300: #57606a
--blue-500: #0969da
--good-500: #0d7d3a
--warn-500: #d97706
--danger-500: #cf222e

/* Spacing */
--gutter: 20px
--panel-gap: 20px

/* Sizing */
--radius-md: 8px
--radius-lg: 12px

/* Shadows */
--shadow-sm: subtle soft shadow
--shadow-1: medium shadow
--shadow-2: large shadow
```

---

## Examples

### Job Application Card List

```html
<div class="workspace">
  <div class="card card-interactive">
    <div class="card-header">
      <div class="card-title">Software Engineer at Acme</div>
      <span class="badge badge-success">Accepted</span>
    </div>
    <div class="card-body">
      <p>Applied 2 weeks ago</p>
      <p>React, TypeScript, Node.js</p>
    </div>
  </div>

  <div class="card card-interactive">
    <div class="card-header">
      <div class="card-title">Design Lead at Creative Co</div>
      <span class="badge badge-warning">Pending Review</span>
    </div>
    <div class="card-body">
      <p>Applied yesterday</p>
      <p>UI/UX, Figma, Design Systems</p>
    </div>
  </div>
</div>
```

### Loading List

```html
<div class="panel-scroll">
  <div class="card">
    <div class="card-header">
      <div class="skeleton skeleton-text" style="width: 50%;"></div>
    </div>
    <div class="card-body">
      <div class="skeleton skeleton-text"></div>
      <div class="skeleton skeleton-text" style="width: 85%;"></div>
    </div>
  </div>
  <!-- Repeated 3x for visual feedback -->
</div>
```

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd+K` / `Ctrl+K` | Open Command Palette |
| `Esc` | Close Command Palette |
| `↑` / `↓` | Navigate commands |
| `Enter` | Execute command |
| `Tab` | Focus next element |
| `Shift+Tab` | Focus previous element |

---

**Generated:** Feb 19, 2026  
**Design System:** White Lab Aesthetic  
**Last Updated:** Command Palette, Full Pattern Suite Implementation
