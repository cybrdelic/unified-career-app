import React, { useMemo, useState } from "react";

type Confidence = "high" | "medium" | "low" | "blocked";

type StageKey = "applied" | "screened" | "interview" | "offer";

type StageRow = {
  key: StageKey;
  label: string;
  value: number | null; // null = unknown / not tracked
  icon?: React.ReactNode;
  statusText?: string; // e.g. "No data tracked yet"
  statusTone?: "muted" | "warning" | "ok";
};

type PipelineConversionCardProps = {
  title?: string;
  periodLabel?: string; // e.g. "Pipeline period"
  periodValue?: string; // e.g. "Last 30d"
  stages: StageRow[];

  // Right pane
  headline?: string; // e.g. "No outcomes tracked yet."
  primaryMessage?: string; // e.g. "Log screening and interview outcomes to unlock conversion analytics."
  bottleneckLabel?: string; // e.g. "Bottleneck"
  bottleneckValue?: string; // e.g. "Applied → Screened"
  cadenceLabel?: string; // e.g. "Cadence"
  cadenceValue?: string; // e.g. "Daily avg: 5.3 • Each fetcher: 2.1"

  // Health / gating
  trackingCoverage?: number; // 0..1
  confidence?: Confidence;

  // Actions
  primaryCta?: { label: string; onClick: () => void };
  secondaryCta?: { label: string; onClick: () => void };

  // Optional hover popovers
  getStageHoverContent?: (stage: StageRow) => React.ReactNode;
  getCardHoverContent?: () => React.ReactNode;

  className?: string;
};

/**
 * PipelineConversionCard
 * - Full-viewport dashboard friendly: fixed height, no page scroll required.
 * - Dense “control surface” layout: left stage list + right explanation/action pane.
 * - Built-in handling for unknown values (null) vs zero.
 * - Optional hover popovers for evidence/definitions.
 */
export function PipelineConversionCard({
  title = "Pipeline Conversion",
  periodLabel = "Pipeline period",
  periodValue = "Last 30d",
  stages,

  headline = "No outcomes tracked yet.",
  primaryMessage =
    "Log screening and interview outcomes to unlock conversion analytics.",
  bottleneckLabel = "Bottleneck",
  bottleneckValue = "Applied → Screened",
  cadenceLabel = "Cadence",
  cadenceValue = "Daily avg: 5.3 • Each fetcher: 2.1",

  trackingCoverage = 0,
  confidence = "blocked",

  primaryCta = { label: "Fix outcome tracking", onClick: () => {} },
  secondaryCta,

  getStageHoverContent,
  getCardHoverContent,

  className,
}: PipelineConversionCardProps) {
  const [hoverStage, setHoverStage] = useState<StageKey | null>(null);
  const [hoverCard, setHoverCard] = useState(false);

  const appliedValue = useMemo(() => {
    const a = stages.find((s) => s.key === "applied");
    return a?.value ?? null;
  }, [stages]);

  const confidenceMeta = useMemo(() => {
    const map: Record<
      Confidence,
      { label: string; dot: string; pill: string; text: string }
    > = {
      high: {
        label: "High confidence",
        dot: "bg-emerald-500",
        pill: "bg-emerald-50 text-emerald-700 ring-emerald-200",
        text: "Metrics are supported by sufficient coverage.",
      },
      medium: {
        label: "Medium confidence",
        dot: "bg-blue-500",
        pill: "bg-blue-50 text-blue-700 ring-blue-200",
        text: "Some metrics are inferred; verify outcomes for accuracy.",
      },
      low: {
        label: "Low confidence",
        dot: "bg-amber-500",
        pill: "bg-amber-50 text-amber-800 ring-amber-200",
        text: "Coverage is limited; treat diagnostics as directional.",
      },
      blocked: {
        label: "Blocked",
        dot: "bg-zinc-400",
        pill: "bg-zinc-100 text-zinc-700 ring-zinc-200",
        text: "Key signals are missing; unlock analytics by logging outcomes.",
      },
    };
    return map[confidence];
  }, [confidence]);

  const coveragePct = Math.round(
    Math.max(0, Math.min(1, trackingCoverage)) * 100
  );

  const stageIcon = (k: StageKey) => {
    // Minimal inline icons (no dependency). Swap with lucide-react if you want.
    const base = "w-4 h-4 text-zinc-500";
    switch (k) {
      case "applied":
        return (
          <svg className={base} viewBox="0 0 24 24" fill="none">
            <path
              d="M7 7h10M7 11h10M7 15h7"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M6 3h12a2 2 0 0 1 2 2v14l-3-2-3 2-3-2-3 2-3-2V5a2 2 0 0 1 2-2Z"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinejoin="round"
              opacity="0.55"
            />
          </svg>
        );
      case "screened":
        return (
          <svg className={base} viewBox="0 0 24 24" fill="none">
            <path
              d="M10.2 14.8 8 12.6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M10.2 14.8 16 9"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M4 6h16v12H4z"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.55"
            />
          </svg>
        );
      case "interview":
        return (
          <svg className={base} viewBox="0 0 24 24" fill="none">
            <path
              d="M6 7h9a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-3 2v-2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.75"
            />
            <path
              d="M10 10h4M10 13h6"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        );
      case "offer":
        return (
          <svg className={base} viewBox="0 0 24 24" fill="none">
            <path
              d="M7 7h10v10H7z"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.55"
            />
            <path
              d="M9 12h6M12 9v6"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        );
    }
  };

  const StageHover = () => {
    if (!hoverStage || !getStageHoverContent) return null;
    const stage = stages.find((s) => s.key === hoverStage);
    if (!stage) return null;

    return (
      <div className="pointer-events-none absolute left-4 top-16 z-20 w-[320px] rounded-xl border border-zinc-200 bg-white/95 p-3 shadow-[0_10px_40px_rgba(0,0,0,0.12)] backdrop-blur">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-sm font-semibold text-zinc-900">
            {stage.label}
          </div>
          <div className="text-[11px] text-zinc-500">
            {stage.value === null ? "Unknown" : `${stage.value}`}
          </div>
        </div>
        <div className="text-xs text-zinc-700">
          {getStageHoverContent(stage)}
        </div>
      </div>
    );
  };

  const CardHover = () => {
    if (!hoverCard || !getCardHoverContent) return null;
    return (
      <div className="absolute right-4 top-4 z-20 w-[360px] rounded-xl border border-zinc-200 bg-white/95 p-3 shadow-[0_10px_40px_rgba(0,0,0,0.12)] backdrop-blur">
        <div className="mb-2 text-sm font-semibold text-zinc-900">
          Why this panel
        </div>
        <div className="text-xs text-zinc-700">{getCardHoverContent()}</div>
      </div>
    );
  };

  return (
    <div
      className={[
        "relative w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white",
        "shadow-[0_8px_30px_rgba(0,0,0,0.06)]",
        className ?? "",
      ].join(" ")}
      onMouseEnter={() => setHoverCard(true)}
      onMouseLeave={() => setHoverCard(false)}
    >
      {/* Subtle top gradient (matches your screenshot vibe) */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_120%_at_20%_0%,rgba(59,130,246,0.14),transparent_55%),radial-gradient(70%_120%_at_80%_0%,rgba(59,130,246,0.10),transparent_60%)]" />

      <CardHover />

      <div className="relative grid grid-cols-12 gap-0">
        {/* LEFT PANE */}
        <div className="col-span-12 md:col-span-7">
          {/* Header strip */}
          <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3">
            <div className="text-sm font-semibold text-zinc-900">{title}</div>
            <div className="flex items-center gap-2">
              <div className="text-[11px] text-zinc-500">{periodLabel}</div>
              <div className="rounded-full bg-zinc-100 px-2 py-1 text-[11px] font-medium text-zinc-700 ring-1 ring-zinc-200">
                {periodValue}
              </div>
              <div
                className={[
                  "inline-flex items-center gap-2 rounded-full px-2 py-1 text-[11px] font-medium ring-1",
                  confidenceMeta.pill,
                ].join(" ")}
                title={confidenceMeta.text}
              >
                <span
                  className={[
                    "h-1.5 w-1.5 rounded-full",
                    confidenceMeta.dot,
                  ].join(" ")}
                />
                {confidenceMeta.label}
              </div>
            </div>
          </div>

          {/* Stage list */}
          <div className="px-2 py-2">
            <StageHover />

            <div className="space-y-1">
              {stages.map((s) => {
                const valueText =
                  s.value === null ? "No data tracked yet" : `${s.value}`;
                const tone = s.statusTone ?? (s.value === null ? "muted" : "ok");

                const statusColor =
                  tone === "warning"
                    ? "text-amber-700"
                    : tone === "ok"
                    ? "text-zinc-700"
                    : "text-zinc-500";

                const rowBg =
                  s.key === "applied"
                    ? "bg-gradient-to-r from-blue-50/70 to-transparent"
                    : "bg-transparent";

                return (
                  <div
                    key={s.key}
                    className={[
                      "group flex items-center justify-between rounded-xl border border-transparent px-3 py-2",
                      "hover:border-zinc-200 hover:bg-zinc-50/60",
                      rowBg,
                    ].join(" ")}
                    onMouseEnter={() => setHoverStage(s.key)}
                    onMouseLeave={() => setHoverStage(null)}
                  >
                    <div className="flex items-center gap-2">
                      <div className="grid h-7 w-7 place-items-center rounded-lg bg-white ring-1 ring-zinc-200">
                        {s.icon ?? stageIcon(s.key)}
                      </div>
                      <div>
                        <div className="text-[12px] font-semibold text-zinc-900">
                          {s.label}
                        </div>
                        <div className={["text-[11px]", statusColor].join(" ")}>
                          {s.statusText ?? valueText}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="text-sm font-semibold text-zinc-900">
                        {s.value === null ? "—" : s.value}
                      </div>
                      <div className="h-6 w-px bg-zinc-200" />
                      <div className="text-[11px] text-zinc-500">
                        {s.key === "applied" && appliedValue !== null
                          ? `${appliedValue}`
                          : ""}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT PANE */}
        <div className="col-span-12 border-t border-zinc-200 md:col-span-5 md:border-l md:border-t-0">
          <div className="px-4 py-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-[12px] font-semibold text-zinc-900">Status</div>
              <div className="text-[11px] text-zinc-500">
                Coverage:{" "}
                <span className="font-medium text-zinc-800">{coveragePct}%</span>
              </div>
            </div>

            <div className="mb-3">
              <div className="text-sm font-semibold text-zinc-900">{headline}</div>
              <div className="mt-1 text-[12px] text-zinc-600">{primaryMessage}</div>
            </div>

            {/* Compact diagnostics list */}
            <div className="space-y-2 rounded-xl border border-zinc-200 bg-white/70 p-3">
              <Row label={bottleneckLabel} value={bottleneckValue} />
              <Row label={cadenceLabel} value={cadenceValue} />
              <Row
                label="Confidence"
                value={confidenceMeta.label}
                valueTone={confidence === "blocked" ? "muted" : "ok"}
                rightIcon={
                  <span
                    className={[
                      "inline-block h-2 w-2 rounded-full",
                      confidenceMeta.dot,
                    ].join(" ")}
                  />
                }
              />
            </div>

            {/* Primary action */}
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={primaryCta.onClick}
                className={[
                  "flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2",
                  "text-[12px] font-semibold text-zinc-900",
                  "shadow-[0_6px_18px_rgba(0,0,0,0.06)]",
                  "hover:bg-zinc-50 active:translate-y-[0.5px]",
                  "focus:outline-none focus:ring-2 focus:ring-blue-500/30",
                ].join(" ")}
              >
                {primaryCta.label}
              </button>

              {secondaryCta ? (
                <button
                  type="button"
                  onClick={secondaryCta.onClick}
                  className={[
                    "rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2",
                    "text-[12px] font-semibold text-zinc-700",
                    "hover:bg-zinc-100 active:translate-y-[0.5px]",
                    "focus:outline-none focus:ring-2 focus:ring-blue-500/30",
                  ].join(" ")}
                >
                  {secondaryCta.label}
                </button>
              ) : null}
            </div>

            {/* Small footnote */}
            <div className="mt-3 text-[11px] text-zinc-500">
              Tip: hover stage rows to inspect evidence and coverage.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  valueTone = "muted",
  rightIcon,
}: {
  label: string;
  value: string;
  valueTone?: "muted" | "ok" | "warning";
  rightIcon?: React.ReactNode;
}) {
  const tone =
    valueTone === "warning"
      ? "text-amber-700"
      : valueTone === "ok"
      ? "text-zinc-800"
      : "text-zinc-500";

  return (
    <div className="flex items-start justify-between gap-3">
      <div className="text-[11px] font-medium text-zinc-600">{label}</div>
      <div className="flex items-center gap-2 text-right">
        <div className={["text-[11px] font-semibold", tone].join(" ")}>
          {value}
        </div>
        {rightIcon}
      </div>
    </div>
  );
}

/** Example usage */
export function ExamplePipelineConversionCard() {
  return (
    <div className="max-w-[920px] p-6">
      <PipelineConversionCard
        periodValue="Last 30d"
        confidence="blocked"
        trackingCoverage={0}
        stages={[
          { key: "applied", label: "Applied", value: 146, statusTone: "ok" },
          {
            key: "screened",
            label: "Screened",
            value: null,
            statusText: "No data tracked yet",
          },
          {
            key: "interview",
            label: "Interview",
            value: null,
            statusText: "No data tracked yet",
          },
          {
            key: "offer",
            label: "Offer",
            value: null,
            statusText: "No data tracked yet",
          },
        ]}
        headline="No outcomes tracked yet."
        primaryMessage="Log screening and interview outcomes to unlock conversion analytics."
        bottleneckValue="Applied → Screened"
        cadenceValue="Daily avg: 5.3 • Each fetcher: 2.1"
        primaryCta={{
          label: "Fix outcome tracking",
          onClick: () => alert("Navigate to tracking setup"),
        }}
        secondaryCta={{
          label: "View details",
          onClick: () => alert("Open diagnostics"),
        }}
        getStageHoverContent={(stage) => (
          <div className="space-y-2">
            <div>
              <div className="font-medium text-zinc-900">Definition</div>
              <div className="text-zinc-700">
                {stage.key === "applied"
                  ? "Applications submitted during the selected period."
                  : stage.key === "screened"
                  ? "Applications that passed an initial screen. Requires outcome logging or inference."
                  : stage.key === "interview"
                  ? "Applications with interview-stage evidence (invite, confirmation, or logged outcome)."
                  : "Applications that resulted in an offer outcome."}
              </div>
            </div>
            <div>
              <div className="font-medium text-zinc-900">Evidence</div>
              <div className="text-zinc-700">
                {stage.value === null
                  ? "Blocked: no stage outcome events detected or logged."
                  : "Supported by logged application events in this window."}
              </div>
            </div>
          </div>
        )}
        getCardHoverContent={() => (
          <div className="space-y-2">
            <div className="text-zinc-700">
              This panel summarizes pipeline stage counts and highlights the limiting
              factor. When outcome coverage is low, conversion metrics are blocked
              and the system recommends instrumentation actions.
            </div>
            <div className="text-zinc-700">
              Contract: values shown as “—” are{" "}
              <span className="font-medium">unknown</span>, not zero.
            </div>
          </div>
        )}
      />
    </div>
  );
}
