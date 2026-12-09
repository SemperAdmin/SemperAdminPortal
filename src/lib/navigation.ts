import {
  Home,
  BookOpen,
  PlaySquare,
  Wrench,
  Search,
  Info,
  Sparkles,
  Building2,
  Shield,
  Award,
  Star,
  ClipboardCheck,
  FileText,
  Link2,
  Megaphone,
  MessageSquareText,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/roles";
import { ROLES } from "@/lib/roles";

export interface NavItem {
  label: string;
  href: string;
  description: string;
  icon: LucideIcon;
  roles: Role[];
  ready: boolean;
  phase: number;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Home",
    href: "/",
    description: "Latest policy updates and featured cards.",
    icon: Home,
    roles: [...ROLES],
    ready: true,
    phase: 3,
  },
  {
    label: "Videos",
    href: "/videos",
    description: "Walkthroughs with chapters and transcripts.",
    icon: PlaySquare,
    roles: [...ROLES],
    ready: true,
    phase: 7,
  },
  {
    label: "Inspections",
    href: "/inspections",
    description: "IGMC and MCAAT checklist programs with item-level references.",
    icon: ClipboardCheck,
    roles: [...ROLES],
    ready: true,
    phase: 9,
  },
  {
    label: "Reports",
    href: "/reports",
    description: "Authoritative report catalog grouped by function, cadence, and audience.",
    icon: FileText,
    roles: [...ROLES],
    ready: true,
    phase: 9,
  },
  {
    label: "Links",
    href: "/links",
    description: "Curated external resources, tools, and references.",
    icon: Link2,
    roles: [...ROLES],
    ready: true,
    phase: 9,
  },
  {
    label: "Tools",
    href: "/tools",
    description: "Interactive admin tools, PDF and DOCX generators.",
    icon: Wrench,
    roles: ["admin", "leader", "commander"],
    ready: true,
    phase: 9,
  },
  {
    label: "Marines",
    href: "/marines",
    description: "What every Marine needs to know about pay, records, and admin work.",
    icon: Shield,
    roles: [...ROLES],
    ready: true,
    phase: 4,
  },
  {
    label: "Leader",
    href: "/leader",
    description: "NCO and SNCO content for coaching Marines, verifying records, and section readiness.",
    icon: Star,
    roles: ["leader", "commander", "admin"],
    ready: true,
    phase: 4,
  },
  {
    label: "Commander",
    href: "/commander",
    description: "Command authority on personnel decisions, discipline, and IPAC relationships.",
    icon: Award,
    roles: ["commander", "admin"],
    ready: true,
    phase: 4,
  },
  {
    label: "Admin",
    href: "/admin",
    description: "T&R-aligned content for S-1/G-1, I&I, and PAC admin work.",
    icon: Building2,
    roles: ["admin", "leader", "commander"],
    ready: true,
    phase: 4,
  },
  {
    label: "Search",
    href: "/search",
    description: "Search content by title, topic, T&R event code, source policy, and references.",
    icon: Search,
    roles: [...ROLES],
    ready: true,
    phase: 6,
  },
  {
    label: "Ask GunnyBot",
    href: "/gunnybot",
    description: "Ask a question and get an answer cited to Portal pages. Not available until the app is approved for official use.",
    icon: MessageSquareText,
    roles: [...ROLES],
    ready: true,
    phase: 11,
  },
  {
    label: "What changed",
    href: "/updates",
    description: "Policy changes, corrections, and new coverage from the last 90 days.",
    icon: Megaphone,
    roles: [...ROLES],
    ready: true,
    phase: 10,
  },
  {
    label: "Citations",
    href: "/citations",
    description: "Every Marine Corps policy referenced across the wiki, with linked pages.",
    icon: BookOpen,
    roles: [...ROLES],
    ready: true,
    phase: 6,
  },
  {
    label: "Style guide",
    href: "/styleguide",
    description: "Design system reference.",
    icon: Sparkles,
    roles: [...ROLES],
    ready: true,
    phase: 2,
  },
  {
    label: "About",
    href: "/about",
    description: "Mission, sources, update cadence, contributors.",
    icon: Info,
    roles: [...ROLES],
    ready: true,
    phase: 4,
  },
];

export function navItemsForRole(role: Role | null): NavItem[] {
  if (!role) return NAV_ITEMS.filter((i) => i.roles.length === 4);
  return NAV_ITEMS.filter((i) => i.roles.includes(role));
}


/** External SharePoint home for unit templates. */
const TEMPLATE_TOOLBOX_URL =
  "https://usmc.sharepoint-mil.us.mcas-gov.us/sites/DCMRA_mra_SemperAdmin/SitePages/TemplateToolBox.aspx";

/** External DoD Forms feedback form. Live address, replaces the SharePoint placeholder. */
const FEEDBACK_URL = "https://forms.osi.apps.mil/r/k5QWzJDL9P";

export interface ReferenceLink {
  label: string;
  href: string;
  /** Opens in a new tab. */
  external?: boolean;
}

/**
 * Role-agnostic reference surfaces. Rendered by the topbar ReferenceMenu
 * dropdown on every breakpoint. The sidebar trees carry role content only.
 */
export const REFERENCE_LINKS: ReferenceLink[] = [
  { label: "Search", href: "/search" },
  { label: "Ask GunnyBot", href: "/gunnybot" },
  { label: "What changed", href: "/updates" },
  { label: "Citations Index", href: "/citations" },
  { label: "Tools", href: "/tools" },
  { label: "Videos", href: "/videos" },
  { label: "Links", href: "/links" },
  { label: "Reports", href: "/reports" },
  { label: "Inspections", href: "/inspections" },
  { label: "TemplateToolBox", href: TEMPLATE_TOOLBOX_URL, external: true },
  // Recently viewed lost its mobile tab to Updates. It stays reachable here
  // under a name a reader does not confuse with the changelog.
  { label: "History", href: "/recent" },
  { label: "About", href: "/about" },
  { label: "Feedback", href: FEEDBACK_URL, external: true },
];
