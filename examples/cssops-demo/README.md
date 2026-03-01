# cssops demo

This is a tiny, self-contained page designed specifically to exercise the `cssops` MCP tools:

- **Real load order** via `pagePath` (HTML `<link>` order + inline `<style>`)
- **Token-driven gutters** via `.workspace { padding: 0 var(--content-pad) }`
- **Local `@import`** (layout stylesheet imports an extra token file)
- **Media filtering** (`@media (max-width: 820px)`) controlled by `viewportWidth` + `onlyActiveMedia`

## Files

- `public/index.html` — demo page
- `public/styles/20-layout.css` — defines `.workspace` and imports tokens
- `public/styles/imports/21-imported-tokens.css` — imported token definition
- `public/styles/30-page.css` — page-scoped token overrides + media query

## How to validate with cssops

Note: MCP servers are long-lived processes. If you recently edited `cssops-mcp/index.js`, use **Developer: Reload Window** in VS Code so the `cssops` server restarts and picks up changes (especially `pagePath`, `followImports`, and media filtering behavior).

In Copilot Chat (with the `cssops` tool enabled), run:

### 1) Trace the gutter source

Tool: `cssops_trace`

Arguments:

```json
{
  "workspaceRoot": "C:/Users/alexf/projects/unified-career-app",
  "pagePath": "examples/cssops-demo/public/index.html",
  "selector": ".workspace",
  "property": "padding",
  "matchMode": "contains",
  "followImports": true,
  "limit": 30
}
```

Expected: winning value should be `0 var(--content-pad)` and cssops should suggest overriding `--content-pad`.

### 2) Show media-query impact

Tool: `cssops_trace`

Arguments (wide viewport):

```json
{
  "workspaceRoot": "C:/Users/alexf/projects/unified-career-app",
  "pagePath": "examples/cssops-demo/public/index.html",
  "selector": "body.page-demo",
  "property": "--content-pad",
  "matchMode": "contains",
  "followImports": true,
  "viewportWidth": 1200,
  "onlyActiveMedia": true,
  "limit": 50
}
```

Arguments (narrow viewport):

```json
{
  "workspaceRoot": "C:/Users/alexf/projects/unified-career-app",
  "pagePath": "examples/cssops-demo/public/index.html",
  "selector": "body.page-demo",
  "property": "--content-pad",
  "matchMode": "contains",
  "followImports": true,
  "viewportWidth": 600,
  "onlyActiveMedia": true,
  "limit": 50
}
```

Expected: the 600px run should show the media-query value winning.
