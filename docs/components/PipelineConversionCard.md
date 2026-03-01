# PipelineConversionCard

This is a “control-surface” Pipeline Conversion card designed for a full-viewport dashboard (no page scroll). It uses a split layout: a left stage list for fast scanning and a right pane for interpretation and action.

The component is explicitly epistemic: stage values can be `null` (unknown / not instrumented) and are rendered as “—” with “No data tracked yet,” rather than lying with zeros.

It includes optional hover popovers (per stage and per card) to deliver dense evidence and definitions without cluttering the primary surface.

The right pane is where the system closes the loop: it states the current block (e.g., missing outcomes), shows the bottleneck, shows coverage/confidence, and provides a primary CTA that maps directly to an executable remediation (e.g., “Fix outcome tracking”).

## Notes

- Styling assumes Tailwind CSS (the component uses utility classes).
- The component is intentionally “dashboard-safe”: it avoids forcing page scroll and expects to live inside a viewport-budgeted layout.
