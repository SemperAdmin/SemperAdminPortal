import { z } from "zod";
import { ROLES } from "@/lib/roles";

const RoleEnum = z.enum(ROLES);

const baseFrontmatter = z.object({
  title: z.string().min(2),
  slug: z.string().min(1),
  summary: z.string().min(10),
  roles: z.array(RoleEnum).min(1),
  lastVerified: z.string(),
  source: z.object({
    title: z.string(),
    publisher: z.string().optional(),
    url: z.string().url().optional(),
  }),
});

export const policySchema = baseFrontmatter.extend({
  kind: z.enum(["MARADMIN", "MCO", "ALMAR", "NAVMC", "DODI"]),
  number: z.string(),
  effectiveDate: z.string(),
  supersedes: z.string().optional(),
});

export const situationSchema = baseFrontmatter.extend({
  scenario: z.string(),
  prerequisites: z.array(z.string()).default([]),
  relatedPolicies: z.array(z.string()).default([]),
  relatedVideos: z.array(z.string()).default([]),
});

export const snippetSchema = baseFrontmatter.extend({
  topic: z.string(),
  bullets: z.array(z.string()).min(2).max(4),
});

/**
 * Hosts a video page is allowed to point at.
 *
 * portal.mcele.usmc.mil is canonical. The two legacy MCeLE hosts stay allowed
 * so an older page does not break a build before it is migrated.
 * marinenet.marines.mil is deliberately absent. Addresses on that host were
 * built from the page slug rather than a media id and resolve to nothing.
 */
const ALLOWED_VIDEO_HOSTS = [
  "portal.mcele.usmc.mil",
  "www.mcele.usmc.mil",
  "mcele.usmc.mil",
] as const;

/**
 * Pages predating the 2026-08-08 URL sweep whose underlying video is gone or
 * was never recorded. Each one points at a placeholder or a dead host and is
 * pending a retire-or-record decision.
 *
 * This list only shrinks. Do not add to it. A new page failing the host check
 * has a real defect, and the fix is a working URL, not an exemption. Delete
 * the constant and the refinement branch reading it once the list is empty.
 */
const VIDEO_URL_QUARANTINE = new Set([
  "fitrep-self-input",
  "how-to-set-alerts-for-new-videos",
  "navmc-11000-walkthrough",
  "pft-grading-overview",
  "promotion-board-records",
  "separation-packet-flow",
]);

function videoUrlProblem(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return `is not a URL. Got "${url}".`;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return `uses the ${parsed.protocol} scheme. Use https.`;
  }
  if (!(ALLOWED_VIDEO_HOSTS as readonly string[]).includes(parsed.host)) {
    return (
      `points at ${parsed.host}, which is not an MCeLE host. ` +
      `Use https://portal.mcele.usmc.mil/content/mcele-portal/en/media/detail.html?Id=<mediaId>.`
    );
  }
  return null;
}

export const videoSchema = baseFrontmatter
  .extend({
    durationSeconds: z.number().int().nonnegative().default(0),
    videoUrl: z.string(),
    youtubeUrl: z.string().url().optional(),
    mceleUrl: z.string().url().optional(),
    posterUrl: z.string().optional(),
    transcript: z.string().optional(),
    chapters: z
      .array(
        z.object({ label: z.string(), startSeconds: z.number().int().min(0) })
      )
      .default([]),
    relatedPolicies: z.array(z.string()).default([]),
  })
  .superRefine((value, ctx) => {
    if (VIDEO_URL_QUARANTINE.has(value.slug)) return;
    // youtubeUrl is off-platform on purpose and carries its own host, so it
    // sits outside this check.
    for (const field of ["videoUrl", "mceleUrl"] as const) {
      const url = value[field];
      if (!url) continue;
      const problem = videoUrlProblem(url);
      if (problem) {
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: `${field} ${problem}`,
        });
      }
    }
  });

export const referenceSchema = baseFrontmatter.extend({
  type: z.enum(["form", "calculator", "checklist"]),
  link: z.string().optional(),
});

export const toolSchema = baseFrontmatter.extend({
  outputType: z.enum(["pdf", "docx", "calculator", "checklist"]),
  routeSlug: z.string(),
});

export const externalToolSchema = baseFrontmatter.extend({
  toolType: z.enum([
    "calculator",
    "monitor",
    "aggregator",
    "generator",
    "simulator",
    "inspector",
    "processor",
  ]),
  externalUrl: z.string().url(),
  // CAC-gated apps (Power Apps on the USMC tenant) carry access: "cac" and
  // requiresCac: true so the card shows a lock pill. Default is public.
  access: z.enum(["public", "cac"]).default("public"),
  requiresCac: z.boolean().default(false),
});

export const LINK_CATEGORIES = [
  "semper-admin",
  "educational",
  "reference",
  "system",
  "ai",
  "teams-channels",
  "sharepoints",
  "more-great-links",
] as const;
export type LinkCategory = (typeof LINK_CATEGORIES)[number];

export const LINK_ACCESS = [
  "public",
  "cac",
  "sharepoint",
  "teams",
  "intranet",
  "unknown",
] as const;
export type LinkAccess = (typeof LINK_ACCESS)[number];

export const linkSchema = baseFrontmatter.extend({
  url: z.string().url(),
  category: z.enum(LINK_CATEGORIES),
  additionalCategories: z.array(z.enum(LINK_CATEGORIES)).default([]),
  audience: RoleEnum.optional(),
  access: z.enum(LINK_ACCESS),
  needsAccessReview: z.boolean().default(false),
  provider: z.string().optional(),
  requiresCac: z.boolean().default(false),
  aliases: z.array(z.string()).default([]),
});

/**
 * Reports collection. Function-based grouping with cadence and audience
 * as filterable tags rather than section headers. Each entry collapses
 * Enterprise and Unit duplicates to a single canonical record. The
 * entryType discriminator splits standard reports from portals and videos,
 * both of which share the same collection.
 *
 * category drives the section headers on /reports, one per category,
 * nested under the groups in REPORT_GROUPS below.
 * cadence drives the run-schedule filter.
 * audience tags who has access at the source system level and drives the
 * audience filter.
 * entryType drives the render shape on the index page.
 */
export const REPORT_CATEGORIES = [
  "manpower",
  "promotions",
  "training",
  "ompf-verification",
  "entitlements",
  "records-audits",
  "ttc",
  "tools",
  "mcaat-admin",
  "mcaat-special-pay",
  "fa-checklists",
] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

/**
 * Section groups on /reports. Routine reports carry the monthly and weekly
 * S-1 work. Inspection readiness carries the MCAAT and IGMC Functional Area
 * reports, which return leads to verify rather than inspection results.
 * Every category belongs to exactly one group, enforced in the page.
 */
export const REPORT_GROUPS = [
  {
    id: "routine",
    label: "Routine reports",
    categories: [
      "manpower",
      "promotions",
      "training",
      "ompf-verification",
      "entitlements",
      "records-audits",
      "ttc",
      "tools",
    ],
  },
  {
    id: "inspection",
    label: "Inspection readiness",
    categories: ["mcaat-admin", "mcaat-special-pay", "fa-checklists"],
  },
] as const satisfies ReadonlyArray<{
  id: string;
  label: string;
  categories: ReadonlyArray<ReportCategory>;
}>;

export const REPORT_CADENCES = [
  "non-routine",
  "mondays",
  "1st-of-month",
  "15th-of-month",
  "u-and-e",
] as const;
export type ReportCadence = (typeof REPORT_CADENCES)[number];

export const REPORT_AUDIENCES = ["enterprise", "unit", "both"] as const;
export type ReportAudience = (typeof REPORT_AUDIENCES)[number];

export const REPORT_ENTRY_TYPES = ["report", "portal", "video"] as const;
export type ReportEntryType = (typeof REPORT_ENTRY_TYPES)[number];

export const REPORT_DEV_STATUSES = [
  "live",
  "in-development",
  "deprecated",
] as const;
export type ReportDevStatus = (typeof REPORT_DEV_STATUSES)[number];

export const reportSchema = baseFrontmatter.extend({
  entryType: z.enum(REPORT_ENTRY_TYPES).default("report"),
  category: z.enum(REPORT_CATEGORIES),
  cadence: z.enum(REPORT_CADENCES).default("non-routine"),
  audience: z.enum(REPORT_AUDIENCES).default("both"),
  devStatus: z.enum(REPORT_DEV_STATUSES).default("live"),
  /**
   * Target URL for the underlying report, portal, or video. Optional so
   * draft entries parse cleanly before the source URL gets confirmed.
   */
  externalUrl: z.string().url().optional(),
  /**
   * Video-only fields. Optional everywhere else. The page reads them only
   * when entryType is "video".
   */
  durationSeconds: z.number().int().nonnegative().optional(),
  videoUrl: z.string().optional(),
  mceleUrl: z.string().url().optional(),
  /**
   * Cross-reference list of sibling report slugs. Resolves the canonical
   * collapse decided in the design phase. Each slug points at another
   * entry in this collection.
   */
  relatedReports: z.array(z.string()).default([]),
  /**
   * Legacy field. The original thin schema carried reportType and url.
   * Keep both optional so any pre-existing entries parse without rewrite.
   */
  reportType: z.string().optional(),
  url: z.string().url().optional(),
});

export const legalSchema = baseFrontmatter.extend({
  type: z.enum(["disclaimer", "terms"]),
});

/**
 * Updates collection. Curated changelog behind /updates.
 *
 * Diverges from baseFrontmatter on purpose. An update record is an event,
 * not a page. It carries no lastVerified and no source object. The date
 * field is the record, and authority resolves through the citations
 * registry by id.
 *
 * The four kinds map to the three words in the page title plus the
 * collapsed roll-up. policy-change reads as changed, correction reads as
 * updated, new-content reads as added, verification-sweep collapses.
 */
export const UPDATE_KINDS = [
  "policy-change",
  "new-content",
  "correction",
  "verification-sweep",
] as const;
export type UpdateKind = (typeof UPDATE_KINDS)[number];

export const UPDATE_IMPACTS = [
  "action-required",
  "awareness",
  "reference",
] as const;
export type UpdateImpact = (typeof UPDATE_IMPACTS)[number];

/**
 * Fixed reporting window. The surface shows the trailing 90 days and
 * nothing else, measured from build time. Entries older than the window
 * stay in the repo as history and stop rendering. Authors treat this as
 * the standing rule, anything worth reading 90 days from now needs a
 * home in the role content itself, not in the changelog.
 */
export const UPDATES_WINDOW_DAYS = 90;

export const updateSchema = z.object({
  slug: z
    .string()
    .min(1)
    .regex(
      /^[a-z0-9-]+$/,
      "Update slug must be lowercase letters, digits, and hyphens"
    ),
  /** ISO date the portal reflected the change. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected an ISO date"),
  /** ISO date the underlying policy took effect, when it differs. */
  effectiveDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected an ISO date")
    .optional(),
  kind: z.enum(UPDATE_KINDS),
  impact: z.enum(UPDATE_IMPACTS),
  title: z.string().min(2),
  summary: z.string().min(10).max(280),
  roles: z.array(RoleEnum).min(1),
  /** Citation registry ids. Validated against the index during sync. */
  citations: z.array(z.string()).default([]),
  /** Absolute portal routes the change lands on. */
  affectedPages: z.array(z.string()).default([]),
  /** Page count for verification-sweep entries. Ignored elsewhere. */
  count: z.number().int().positive().optional(),
  /** Slug of a later entry that reverses or replaces this one. */
  supersededBy: z.string().nullable().default(null),
});

export type Update = z.infer<typeof updateSchema>;

export const UNIT_TYPES = ["s1-g1", "i-and-i", "pac"] as const;
export const ADMIN_FUNCTIONS = ["GENA", "OPER", "MPMN", "PERA"] as const;
export const SKILL_LEVELS = [1000, 2000, 2100] as const;
export const ADMIN_MOS = ["0102", "0111", "0170"] as const;

/**
 * IPAC applicability marker. Tags admin content with the workflow venue
 * split between unit S-1 and the Installation Personnel Administration
 * Center. Orthogonal to unitType. unitType picks the surface venue
 * (s1-g1, i-and-i, pac). ipacApplicability picks the routing pattern.
 *
 * primary: IPAC owns the workflow end to end.
 * shared: unit S-1 initiates, IPAC processes.
 * unit-only: unit S-1 owns the workflow, IPAC has no role.
 * command-only: command-level surface, no IPAC and no unit S-1 desk.
 *
 * Default of unit-only keeps existing pages neutral on rollover.
 */
export const IPAC_APPLICABILITY = [
  "primary",
  "shared",
  "unit-only",
  "command-only",
] as const;

export const adminSchema = baseFrontmatter.extend({
  unitType: z.enum(UNIT_TYPES),
  topic: z.string().min(2),
  function: z.enum(ADMIN_FUNCTIONS),
  skillLevel: z.union([z.literal(1000), z.literal(2000), z.literal(2100)]),
  trEventCode: z
    .string()
    .regex(/^\d{4}-[A-Z]{4}-\d{4}$/, "Expected format like 0111-PERA-1001")
    .optional(),
  sourcePolicy: z.string().optional(),
  sourceChapter: z.string().optional(),
  sourceSection: z.string().optional(),
  mosPerforming: z.array(z.enum(ADMIN_MOS)).min(1),
  ipacApplicability: z.enum(IPAC_APPLICABILITY).default("unit-only"),
  billets: z.array(z.string()).default([]),
  gradesPerforming: z.array(z.string()).default([]),
  sustainmentInterval: z.string().default("12 months"),
  evaluationCoded: z.boolean().default(false),
  readinessCoded: z.boolean().default(false),
  references: z.array(z.string()).default([]),
  performanceSteps: z.array(z.string()).default([]),
  relatedRoles: z
    .object({
      marine: z.string().optional(),
      leader: z.string().optional(),
      commander: z.string().optional(),
    })
    .optional(),
});

export const INSPECTION_TRACKS = ["igmc", "mcaat"] as const;
export type InspectionTrack = (typeof INSPECTION_TRACKS)[number];

export const INSPECTION_CATEGORIES = ["CoRE", "CoRE+", "Non-CoRE"] as const;
export type InspectionCategory = (typeof INSPECTION_CATEGORIES)[number];

export const INSPECTION_AUDIENCES = [
  "IPAC",
  "REPORTING",
  "SUPPORTING",
  "DO",
  "FO",
  "OUTSIDE_AGENCY",
] as const;
export type InspectionAudience = (typeof INSPECTION_AUDIENCES)[number];

/**
 * Inspector guide per-item enrichment. Sidecar JSON per FA at
 * content/inspections/igmc-guides/<faNumber>.json. Sync joins by item code
 * into src/generated/inspector-guides.json. Schema defaults keep partial
 * guides legal so authors can ship sections as they verify.
 */
export const inspectorGuideQuoteSchema = z.object({
  citation: z.string().min(1),
  text: z.string().min(1),
});

export const INSPECTOR_GUIDE_SEVERITIES = [
  "compliant",
  "discrepancy",
  "finding",
] as const;
export const inspectorGuideSeveritySchema = z.enum(INSPECTOR_GUIDE_SEVERITIES);

export const inspectorGuideStepSchema = z.object({
  step: z.string().min(1),
  actions: z.array(z.string()).default([]),
  callout: z.string().optional(),
  severity: inspectorGuideSeveritySchema.optional(),
});

export const inspectorGuideItemSchema = z.object({
  title: z.string().optional(),
  regulatory: z
    .object({
      quotes: z.array(inspectorGuideQuoteSchema).default([]),
      summary: z.string().default(""),
    })
    .default({ quotes: [], summary: "" }),
  howToInspect: z.array(inspectorGuideStepSchema).default([]),
  questionsToAsk: z.array(z.string()).default([]),
  verification: z.array(z.string()).default([]),
  verified: z.boolean().default(false),
});

export const inspectorGuideSchema = z.object({
  faNumber: z.string().min(1),
  sourceDoc: z.string().optional(),
  lastVerified: z.string(),
  verifiedAtSource: z.boolean().default(false),
  items: z.record(z.string(), inspectorGuideItemSchema),
});

export type InspectorGuideQuote = z.infer<typeof inspectorGuideQuoteSchema>;
export type InspectorGuideStep = z.infer<typeof inspectorGuideStepSchema>;
export type InspectorGuideItem = z.infer<typeof inspectorGuideItemSchema>;
export type InspectorGuide = z.infer<typeof inspectorGuideSchema>;

const inspectionItemSchema = z.object({
  code: z.string().min(1),
  question: z.string().min(2),
  references: z.array(z.string()).default([]),
  evidenceHint: z.string().nullable(),
  /**
   * Accepts a single audience or an array. Admin items historically tagged
   * one audience per row. Finance items tag multiple, so the field accepts
   * either shape. Detail pages normalize to an array on read.
   */
  audience: z
    .union([
      z.enum(INSPECTION_AUDIENCES),
      z.array(z.enum(INSPECTION_AUDIENCES)),
    ])
    .optional(),
});

const inspectionSubsectionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(2),
  description: z.string().optional(),
  items: z.array(inspectionItemSchema).min(1),
});

/**
 * Inspection program schema. JSON-sourced under content/inspections/<track>/.
 *
 * Diverges from baseFrontmatter on purpose. Inspection programs carry a
 * programNumber and a sponsor, not the publisher-style source object the
 * MDX collections share. Programs use a tighter staleness cadence
 * (6 months aging, 12 months stale) since IGMC programs roll annually.
 */
export const inspectionSchema = z.object({
  track: z.enum(INSPECTION_TRACKS),
  programNumber: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(2),
  summary: z.string().min(10).max(280),
  roles: z.array(RoleEnum).min(1),
  sponsor: z.string().min(2),
  category: z.enum(INSPECTION_CATEGORIES).optional(),
  faName: z.string().optional(),
  applicabilityLevel: z.string().min(2),
  effectiveDate: z.string().min(8),
  lastVerified: z.string(),
  section: z.string().optional(),
  categoryLabel: z.string().optional(),
  supersedes: z.string().optional(),
  source: z.object({
    title: z.string(),
    publisher: z.string().optional(),
    url: z.string().url().optional(),
  }),
  subsections: z.array(inspectionSubsectionSchema).min(1),
});

export type InspectionItem = z.infer<typeof inspectionItemSchema>;
export type InspectionSubsection = z.infer<typeof inspectionSubsectionSchema>;
export type Inspection = z.infer<typeof inspectionSchema>;

/**
 * Inspection-specific staleness cadence. IGMC programs publish annually,
 * so the 12 / 24 month rule used elsewhere misses the cycle. Use this
 * helper anywhere the LastVerified component renders an inspection.
 */
export function classifyInspectionStatus(
  lastVerified: string
): "fresh" | "aging" | "stale" {
  const months =
    (Date.now() - new Date(lastVerified).getTime()) /
    (1000 * 60 * 60 * 24 * 30);
  if (months >= 12) return "stale";
  if (months >= 6) return "aging";
  return "fresh";
}

export const roleContentSchema = baseFrontmatter.extend({
  topic: z.string().min(2),
  /**
   * Optional explicit ordering within a topic. Lower numbers render first.
   * When present, overrides the default alphabetical-by-title sort.
   * Use for sequential content (e.g., turnover phases) where alphabetical
   * order misrepresents the operational flow.
   */
  order: z.number().int().optional(),
  trEventCode: z
    .string()
    .regex(/^\d{4}-[A-Z]{4}-\d{4}$/, "Expected format like 0111-PERA-1001")
    .optional(),
  sourcePolicy: z.string().optional(),
  sourceChapter: z.string().optional(),
  sourceSection: z.string().optional(),
  performanceSteps: z.array(z.string()).default([]),
  references: z.array(z.string()).default([]),
  relatedRoles: z
    .object({
      marine: z.string().optional(),
      leader: z.string().optional(),
      commander: z.string().optional(),
      admin: z.string().optional(),
    })
    .optional(),
});

export type UnitType = (typeof UNIT_TYPES)[number];
export type AdminFunction = (typeof ADMIN_FUNCTIONS)[number];
export type SkillLevel = (typeof SKILL_LEVELS)[number];
export type AdminMos = (typeof ADMIN_MOS)[number];
export type IpacApplicability = (typeof IPAC_APPLICABILITY)[number];

export type Policy = z.infer<typeof policySchema>;
export type Situation = z.infer<typeof situationSchema>;
export type Snippet = z.infer<typeof snippetSchema>;
export type Video = z.infer<typeof videoSchema>;
export type Reference = z.infer<typeof referenceSchema>;
export type Tool = z.infer<typeof toolSchema>;
export type Link = z.infer<typeof linkSchema>;
export type Report = z.infer<typeof reportSchema>;
export type Legal = z.infer<typeof legalSchema>;
export type AdminContent = z.infer<typeof adminSchema>;
export type RoleContent = z.infer<typeof roleContentSchema>;

/**
 * Citation type enum. Drives the parent-policy classification on every
 * citation record. Add a new value with care. Downstream filters and UI
 * surfaces switch on it.
 */
export const CITATION_TYPES = [
  "MCO",
  "MARADMIN",
  "PAA",
  "PAAN",
  "ALMAR",
  "ALNAV",
  "NAVMC",
  "DODFMR",
  "DODI",
  "DODD",
  "DODM",
  "SECNAV",
  "SECNAVINST",
  "JAGINST",
  "FPM",
  "MCTFSPRIUM",
  "DD-FORM",
  "NAVMC-FORM",
  "FAC",
  "USC",
  "CFR",
  "MCBUL",
  "OTHER",
] as const;
export type CitationType = (typeof CITATION_TYPES)[number];

/**
 * Citation record. Each entry is one parent policy or authority document.
 * Authored under content/citations/<id>.mdx. The id field is the URL-safe
 * slug used as the filename. The aliases array carries every input string
 * the resolver should accept as a match for this entry. Add new aliases
 * over time as audit output surfaces uncovered forms.
 */
export const citationSchema = z.object({
  id: z
    .string()
    .min(1)
    .regex(
      /^[a-z0-9-]+$/,
      "Citation id must be lowercase letters, digits, and hyphens"
    ),
  aliases: z.array(z.string().min(1)).min(1),
  title: z.string().min(2),
  type: z.enum(CITATION_TYPES),
  number: z.string().min(1),
  publisher: z.string().min(2),
  effectiveDate: z.string().optional(),
  lastVerified: z.string(),
  externalUrl: z.string().url().optional(),
  /**
   * True when the source exists behind authentication (MOL, MISSA, DoD
   * distribution) and carries no public URL by design. The citations
   * index renders these as gated instead of missing, and the entry body
   * documents the access path.
   */
  gatedSource: z.boolean().default(false),
  supersedes: z.array(z.string()).default([]),
  roles: z.array(RoleEnum).min(1),
  hidden: z.boolean().default(false),
});

export type Citation = z.infer<typeof citationSchema>;

/**
 * Resolver-side alias normalization. Uppercases, collapses runs of
 * whitespace, trims. Phase 1 keeps this conservative. The Phase 2 resolver
 * composes this with section-suffix stripping for raw author input.
 *
 * Mirror in scripts/citations-validate.mjs. Keep the two in lockstep.
 */
export function normalizeCitationAlias(input: string): string {
  return input
    .toUpperCase()
    .replace(
      /\b(VOL|VOLS|CH|CHAP|CHAPTER|SEC|SECT|SECTION|PAR|PARA|PARAGRAPH|ENCL|ENCLOSURE|APP|APPENDIX|ART|ARTICLE)\./g,
      "$1 "
    )
    .replace(/,/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Cross-collection check. Two citation records claiming the same alias make
 * the resolver ambiguous and silently break URL fixes. The sync pipeline
 * runs this after parsing every citation file. A duplicate throws and fails
 * the build.
 */
export function assertUniqueCitationAliases(
  items: ReadonlyArray<{ id: string; aliases: ReadonlyArray<string> }>
): void {
  const owners = new Map<string, { id: string; raw: string }>();
  for (const item of items) {
    for (const raw of item.aliases) {
      const key = normalizeCitationAlias(raw);
      const prior = owners.get(key);
      if (prior && prior.id !== item.id) {
        throw new Error(
          "Duplicate citation alias " +
            JSON.stringify(raw) +
            " claimed by both " +
            prior.id +
            " and " +
            item.id +
            ". Resolve in content/citations/."
        );
      }
      owners.set(key, { id: item.id, raw });
    }
  }
}
