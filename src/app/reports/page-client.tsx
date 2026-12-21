"use client";

import * as React from "react";
import {
  FileText,
  ExternalLink,
  Users,
  Award,
  GraduationCap,
  FileCheck,
  DollarSign,
  ClipboardCheck,
  ArrowLeftRight,
  Wrench,
  LayoutDashboard,
  PlayCircle,
  AlertTriangle,
  ShieldCheck,
  Coins,
  ListChecks,
} from "lucide-react";
import { PageHeader } from "@/components/domain/page-header";
import { MetaRow } from "@/components/domain/meta-row";
import { FilterBar, type FilterChip } from "@/components/domain/filter-bar";
import { StatusPill } from "@/components/ui/status-pill";
import { RoleChip } from "@/components/domain/role-chip";
import type { Role } from "@/lib/roles";
import reportsData from "@/generated/reports.json";
import {
  REPORT_CATEGORIES,
  REPORT_GROUPS,
  type ReportCategory,
  type ReportCadence,
  type ReportAudience,
  type ReportEntryType,
  type ReportDevStatus,
} from "@/lib/content/schemas";
import { cn } from "@/lib/utils";
import { classifyFreshness } from "@/lib/verification";

interface ReportData {
  slug: string;
  title: string;
  summary: string;
  roles: Role[];
  lastVerified: string;
  entryType?: ReportEntryType;
  category?: ReportCategory;
  cadence?: ReportCadence;
  audience?: ReportAudience;
  devStatus?: ReportDevStatus;
  externalUrl?: string;
  videoUrl?: string;
  mceleUrl?: string;
  durationSeconds?: number;
  relatedReports?: string[];
  // Legacy fields. Tolerated for old entries.
  reportType?: string;
  url?: string;
}


const CATEGORY_META: Record<
  ReportCategory,
  { label: string; description: string; icon: React.ComponentType<{ className?: string }> }
> = {
  manpower: {
    label: "Manpower Management",
    description: "Track who is on rolls, in billets, inbound, outbound, separating.",
    icon: Users,
  },
  promotions: {
    label: "Promotions",
    description: "JEPES, select grade, non-recommended, passed for promotion.",
    icon: Award,
  },
  training: {
    label: "Training and PME",
    description: "CPTR, PME completion, weapons quals, training failures.",
    icon: GraduationCap,
  },
  "ompf-verification": {
    label: "OMPF Verification",
    description: "Monthly OMPF audit reports for S-1. Run the 1st of every month.",
    icon: FileCheck,
  },
  entitlements: {
    label: "Entitlements and Pay",
    description: "BAH, BNA, COLA-related entitlements, SBP, MGIB, MBR-to-MBR, pay errors.",
    icon: DollarSign,
  },
  "records-audits": {
    label: "Records Audits",
    description: "Compliance audits for OMPF and admin records. Most run weekly on Mondays.",
    icon: ClipboardCheck,
  },
  ttc: {
    label: "TTC and Transactions",
    description: "Transaction review, certifier stats, TTC errors and lookups.",
    icon: ArrowLeftRight,
  },
  tools: {
    label: "Tools",
    description: "Builders and utilities supporting the report catalog.",
    icon: Wrench,
  },
  "mcaat-admin": {
    label: "MCAAT Admin Checks",
    description: "By-name findings from the MCAAT Admin checklist, with a scorecard. Rows cleared by an R168 ZZ drop off.",
    icon: ShieldCheck,
  },
  "mcaat-special-pay": {
    label: "MCAAT Special Pays",
    description: "Open, credit, checkage, gap, and overlap checks for the 11 special pays, with a scorecard.",
    icon: Coins,
  },
  "fa-checklists": {
    label: "IGMC Functional Area",
    description: "Unit S-1 reports covering 76 of 89 reportable IGMC FA checklist items. Each shows your own unit.",
    icon: ListChecks,
  },
};

const CADENCE_LABEL: Record<ReportCadence, string> = {
  "non-routine": "Non-routine",
  mondays: "Mondays",
  "1st-of-month": "1st of month",
  "15th-of-month": "15th of month",
  "u-and-e": "U&E",
};

const AUDIENCE_LABEL: Record<ReportAudience, string> = {
  enterprise: "Enterprise",
  unit: "Unit",
  both: "Both",
};

function getResolvedUrl(r: ReportData): string | undefined {
  return r.externalUrl ?? r.videoUrl ?? r.mceleUrl ?? r.url;
}

function isExternal(url: string | undefined): boolean {
  return !!url && url.startsWith("http");
}

function Pill({
  label,
  tone = "default",
}: {
  label: string;
  tone?: "default" | "accent" | "muted";
}) {
  const toneStyles: Record<typeof tone, string> = {
    default:
      "border-[var(--color-border-strong)] text-[var(--color-muted-foreground)]",
    accent: "border-[var(--color-usmc-scarlet)] text-[var(--color-usmc-scarlet)]",
    muted: "border-[var(--color-border)] text-[var(--color-muted-foreground)]",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[var(--radius-xs)] border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide",
        toneStyles[tone]
      )}
    >
      {label}
    </span>
  );
}

function ReportCard({ r }: { r: ReportData }) {
  const url = getResolvedUrl(r);
  const external = isExternal(url);
  const status = classifyFreshness(r.lastVerified);
  const inDev = r.devStatus === "in-development";

  return (
    <a
      href={url || "#"}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={cn(
        "group relative flex flex-col gap-3 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-card)] p-5 transition-all",
        !url && "cursor-default",
        url &&
          "hover:-translate-y-0.5 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]"
      )}
    >
      <span
        aria-hidden="true"
        className="absolute left-0 top-0 h-full w-1 opacity-0 transition-opacity group-hover:opacity-100"
        style={{ backgroundColor: "var(--color-usmc-scarlet)" }}
      />
      <div className="flex items-center justify-between gap-2">
        <div
          className="grid size-9 place-items-center rounded-[var(--radius-sm)]"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--color-usmc-scarlet) 12%, transparent)",
            color: "var(--color-usmc-scarlet)",
          }}
        >
          <FileText className="size-4" aria-hidden="true" />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {r.audience && (
            <Pill label={AUDIENCE_LABEL[r.audience]} tone="accent" />
          )}
          {r.cadence && r.cadence !== "non-routine" && (
            <Pill label={CADENCE_LABEL[r.cadence]} />
          )}
          {inDev ? (
            <StatusPill status="aging" label="In dev" size="xs" />
          ) : (
            <StatusPill
              status={status}
              label={
                status === "fresh" ? "Verified" : status === "aging" ? "Aging" : "Stale"
              }
              size="xs"
            />
          )}
        </div>
      </div>
      <div>
        <h3 className="text-base font-bold tracking-tight">{r.title}</h3>
        <p className="mt-1 text-sm leading-snug text-[var(--color-muted-foreground)]">
          {r.summary}
        </p>
      </div>
      <div className="mt-auto flex items-center justify-between border-t border-[var(--color-border)] pt-3">
        <div className="flex flex-wrap gap-1">
          {r.roles.map((role) => (
            <RoleChip key={role} role={role} size="xs" icon={false} />
          ))}
        </div>
        {url && (
          <span
            className="inline-flex items-center gap-1 text-xs font-semibold"
            style={{ color: "var(--color-usmc-scarlet)" }}
          >
            {external ? "Open" : "View"}
            <ExternalLink className="size-3" aria-hidden="true" />
          </span>
        )}
      </div>
    </a>
  );
}

function VideoCard({ r }: { r: ReportData }) {
  const url = getResolvedUrl(r);
  const external = isExternal(url);
  return (
    <a
      href={url || "#"}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="group flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-card)] p-5 transition-all hover:-translate-y-0.5 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]"
    >
      <div
        className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-[var(--radius-sm)]"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--color-usmc-scarlet) 14%, transparent)",
          color: "var(--color-usmc-scarlet)",
        }}
      >
        <PlayCircle className="size-5" aria-hidden="true" />
      </div>
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-[var(--radius-xs)] border border-[var(--color-border-strong)] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--color-muted-foreground)]">
            Video
          </span>
          {r.audience && (
            <Pill label={AUDIENCE_LABEL[r.audience]} tone="accent" />
          )}
        </div>
        <h3 className="mt-1 text-base font-bold tracking-tight">{r.title}</h3>
        <p className="mt-0.5 text-sm leading-snug text-[var(--color-muted-foreground)]">
          {r.summary}
        </p>
      </div>
    </a>
  );
}

function PortalCard({ r }: { r: ReportData }) {
  const url = getResolvedUrl(r);
  const external = isExternal(url);
  const inDev = r.devStatus === "in-development";
  return (
    <a
      href={url || "#"}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={cn(
        "group flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-card)] p-6 transition-all",
        !url && "cursor-default",
        url &&
          "hover:-translate-y-0.5 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]"
      )}
    >
      <div className="flex items-center justify-between">
        <div
          className="grid size-11 place-items-center rounded-[var(--radius-md)]"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--color-brass) 14%, transparent)",
            color: "var(--color-brass)",
          }}
        >
          <LayoutDashboard className="size-5" aria-hidden="true" />
        </div>
        {inDev && <StatusPill status="aging" label="In development" size="xs" />}
      </div>
      <div>
        <h3 className="text-lg font-bold tracking-tight">{r.title}</h3>
        <p className="mt-1 text-sm leading-snug text-[var(--color-muted-foreground)]">
          {r.summary}
        </p>
      </div>
    </a>
  );
}

// Every role sees every report. The roles array on each entry renders as
// audience chips on the card and does not gate visibility.
const ALL_REPORTS = reportsData as ReportData[];

// Each category renders inside exactly one group. A category missing from
// REPORT_GROUPS would vanish from the page without a word, so the build fails
// here instead.
const GROUPED_CATEGORIES = new Set<ReportCategory>(
  REPORT_GROUPS.flatMap((g) => g.categories)
);
const UNGROUPED = REPORT_CATEGORIES.filter((c) => !GROUPED_CATEGORIES.has(c));
if (UNGROUPED.length > 0) {
  throw new Error(
    "Report categories missing from REPORT_GROUPS: " + UNGROUPED.join(", ")
  );
}

type AudienceFilter = "all" | "unit" | "enterprise";
type CadenceFilter = "all" | ReportCadence;

function matchesAudience(r: ReportData, a: AudienceFilter): boolean {
  if (a === "all") return true;
  return r.audience === a || r.audience === "both";
}

function matchesCadence(r: ReportData, c: CadenceFilter): boolean {
  return c === "all" || (r.cadence ?? "non-routine") === c;
}

export default function ReportsIndex() {
  const [audience, setAudience] = React.useState<AudienceFilter>("all");
  const [cadence, setCadence] = React.useState<CadenceFilter>("all");

  const visible = React.useMemo(
    () =>
      ALL_REPORTS.filter(
        (r) => matchesAudience(r, audience) && matchesCadence(r, cadence)
      ),
    [audience, cadence]
  );

  const videos = visible.filter((r) => r.entryType === "video");
  const portals = visible.filter((r) => r.entryType === "portal");
  const reports = visible.filter(
    (r) => !r.entryType || r.entryType === "report"
  );

  const reportsByCategory = React.useMemo(() => {
    const grouped = Object.fromEntries(
      REPORT_CATEGORIES.map((c) => [c, [] as ReportData[]])
    ) as Record<ReportCategory, ReportData[]>;
    for (const r of reports) {
      const cat = (r.category ?? "tools") as ReportCategory;
      if (grouped[cat]) grouped[cat].push(r);
    }
    // A scorecard drills through to every report in its category, so it
    // leads the category. Everything else sorts by title.
    const isScorecard = (r: ReportData) => r.title.endsWith("Scorecard");
    for (const c of REPORT_CATEGORIES) {
      grouped[c].sort(
        (a, b) =>
          Number(isScorecard(b)) - Number(isScorecard(a)) ||
          a.title.localeCompare(b.title)
      );
    }
    return grouped;
  }, [reports]);

  // Chip counts reflect the other filter, so each number reads as "what you
  // get if you pick this".
  const byCadence = React.useMemo(
    () => ALL_REPORTS.filter((r) => matchesCadence(r, cadence)),
    [cadence]
  );
  const byAudience = React.useMemo(
    () => ALL_REPORTS.filter((r) => matchesAudience(r, audience)),
    [audience]
  );
  const audienceChips: FilterChip[] = [
    { id: "all", label: "All", count: byCadence.length },
    { id: "unit", label: "Unit User", count: byCadence.filter((r) => matchesAudience(r, "unit")).length },
    { id: "enterprise", label: "Enterprise", count: byCadence.filter((r) => matchesAudience(r, "enterprise")).length },
  ];
  const cadenceChips: FilterChip[] = [
    { id: "all", label: "Any schedule", count: byAudience.length },
    ...(Object.keys(CADENCE_LABEL) as ReportCadence[])
      .map((c) => ({
        id: c,
        label: CADENCE_LABEL[c],
        count: byAudience.filter((r) => matchesCadence(r, c)).length,
      }))
      .filter((c) => c.count > 0),
  ];

  const groups = REPORT_GROUPS.map((g) => {
    const cats = g.categories.filter((c) => reportsByCategory[c].length > 0);
    const count = cats.reduce((n, c) => n + reportsByCategory[c].length, 0);
    return { ...g, cats, count };
  }).filter((g) => g.count > 0);

  const jumps = [
    ...(portals.length > 0 ? [{ id: "portals", label: "Portals", count: portals.length }] : []),
    ...groups.map((g) => ({ id: `group-${g.id}`, label: g.label, count: g.count })),
    ...(videos.length > 0 ? [{ id: "tutorials", label: "Access tutorials", count: videos.length }] : []),
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Reference"
        tags={
          <StatusPill
            status="fresh"
            label={`${ALL_REPORTS.length} entries`}
          />
        }
        title="REPORTS"
        summary="Authoritative report catalog for S-1 shops and command teams. Filter by audience and run schedule, or jump to a section."
      >
        <MetaRow
          items={[
            { label: "Reports", value: reports.length },
            { label: "Portals", value: portals.length },
            { label: "Videos", value: videos.length },
          ]}
        />
      </PageHeader>

      <div
        className="mb-6 flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-2)] p-4"
        role="note"
      >
        <AlertTriangle
          className="mt-0.5 size-4 shrink-0 text-[var(--color-warning)]"
          aria-hidden="true"
        />
        <p className="text-sm text-[var(--color-foreground)]">
          Log into Reports before opening any link and confirm your SAAR is
          current. Unit User reports show your own unit. Enterprise reports ask
          for a RUC or ARUC. Check the unit code before you treat an empty
          result as no findings.
        </p>
      </div>

      <FilterBar
        label="Audience"
        chips={audienceChips}
        activeId={audience}
        onChange={(id) => setAudience(id as AudienceFilter)}
        className="mb-3"
      />
      <FilterBar
        label="Run schedule"
        chips={cadenceChips}
        activeId={cadence}
        onChange={(id) => setCadence(id as CadenceFilter)}
      />

      {jumps.length > 1 && (
        <nav aria-label="Report sections" className="mb-10 flex flex-wrap gap-2">
          {jumps.map((j) => (
            <a
              key={j.id}
              href={`#${j.id}`}
              className="inline-flex h-7 items-center gap-1.5 rounded-[var(--radius-chip)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-[12px] font-semibold text-[var(--color-muted-foreground)] transition-colors hover:border-[var(--color-foreground)] hover:text-[var(--color-foreground)]"
            >
              {j.label}
              <span className="font-mono text-[10px] text-[var(--color-subtle-foreground)]">
                {j.count}
              </span>
            </a>
          ))}
        </nav>
      )}

      {portals.length > 0 && (
        <section id="portals" className="mb-16 scroll-mt-24">
          <h2 className="mb-4 text-[22px] font-bold tracking-tight">Portals</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {portals.map((p) => (
              <PortalCard key={p.slug} r={p} />
            ))}
          </div>
        </section>
      )}

      {groups.map((g) => (
        <section key={g.id} id={`group-${g.id}`} className="mb-16 scroll-mt-24">
          <div className="mb-6 flex items-baseline justify-between gap-3 border-b border-[var(--color-border)] pb-2">
            <h2 className="text-[22px] font-bold tracking-tight">{g.label}</h2>
            <span className="font-mono text-xs text-[var(--color-subtle-foreground)]">
              {g.count} reports
            </span>
          </div>

          {g.id === "inspection" && (
            <div
              className="mb-8 flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-2)] p-4"
              role="note"
            >
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-[var(--color-usmc-scarlet)]"
                aria-hidden="true"
              />
              <p className="text-sm text-[var(--color-foreground)]">
                These reports return by-name leads from MCTFS, not inspection
                results. Verify each finding against the source document before
                you act on it.
              </p>
            </div>
          )}

          {g.cats.map((cat) => {
            const items = reportsByCategory[cat];
            const meta = CATEGORY_META[cat];
            const Icon = meta.icon;
            return (
              <div key={cat} className="mb-12 last:mb-0">
                <div className="mb-4 flex items-start gap-3">
                  <div
                    className="mt-0.5 grid size-9 place-items-center rounded-[var(--radius-sm)]"
                    style={{
                      backgroundColor:
                        "color-mix(in srgb, var(--color-usmc-scarlet) 10%, transparent)",
                      color: "var(--color-usmc-scarlet)",
                    }}
                  >
                    <Icon className="size-4" />
                  </div>
                  <div>
                    <h3 className="text-[17px] font-semibold tracking-tight">
                      {meta.label}
                      <span className="ml-2 font-mono text-xs font-normal text-[var(--color-subtle-foreground)]">
                        {items.length}
                      </span>
                    </h3>
                    <p className="text-sm text-[var(--color-muted-foreground)]">
                      {meta.description}
                    </p>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {items.map((r) => (
                    <ReportCard key={r.slug} r={r} />
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      ))}

      {videos.length > 0 && (
        <section id="tutorials" className="mb-16 scroll-mt-24">
          <h2 className="mb-4 text-[22px] font-bold tracking-tight">Access tutorials</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {videos.map((v) => (
              <VideoCard key={v.slug} r={v} />
            ))}
          </div>
        </section>
      )}

      {visible.length === 0 && (
        <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-2)] p-8 text-center">
          <p className="text-sm text-[var(--color-muted-foreground)]">
            No reports match these filters. Set Audience or Run schedule back
            to the first chip.
          </p>
        </div>
      )}
    </div>
  );
}
