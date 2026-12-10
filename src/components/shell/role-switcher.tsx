"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ROLES, ROLE_META, ROLE_HOME, type Role } from "@/lib/roles";
import { useRoleStore } from "@/lib/store/role-store";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";

/** Visible label and accessible description for the role switch. */
export const ROLE_SWITCH_LABEL = "View as";
export const ROLE_SWITCH_NOTE = "Display filter only, not access control";

export interface RoleSwitcherProps {
  className?: string;
  /** Classes for the segmented button group inside the labelled wrapper. */
  groupClassName?: string;
  /**
   * Navigates to the selected role's landing page after switching.
   * Defaults to true so a switch always lands the user in matching context.
   */
  navigateOnSwitch?: boolean;
  /** Fires after a successful switch. The mobile drawer closes through this. */
  onSwitched?: () => void;
}

/**
 * RoleSwitcher - segmented control for the active role.
 *
 * The single role-switching surface per the redesign spec: rendered in the
 * topbar on desktop and at the top of the drawer on mobile. The sidebar
 * "Viewing as" header stays read-only. Buttons carry aria-pressed, matching
 * the FilterBar chip pattern.
 *
 * The role is a view filter, not a permission. A visible "View as" label,
 * a title tooltip, and an accessible description say so on every surface.
 */
export function RoleSwitcher({
  className,
  groupClassName,
  navigateOnSwitch = true,
  onSwitched,
}: RoleSwitcherProps) {
  const router = useRouter();
  const mounted = useMounted();
  const role = useRoleStore((s) => s.role);
  const setRole = useRoleStore((s) => s.setRole);

  const active = mounted ? role : null;
  const labelId = React.useId();
  const noteId = React.useId();

  function select(next: Role) {
    if (next === active) return;
    setRole(next);
    if (navigateOnSwitch) router.push(ROLE_HOME[next]);
    onSwitched?.();
  }

  return (
    <div
      className={cn("flex items-center gap-1.5", className)}
      title={ROLE_SWITCH_NOTE}
    >
      <span
        id={labelId}
        className="shrink-0 text-[11px] font-bold tracking-wide whitespace-nowrap text-[var(--color-muted-foreground)] uppercase"
      >
        {ROLE_SWITCH_LABEL}
      </span>
      <span id={noteId} className="sr-only">
        {ROLE_SWITCH_NOTE}
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        aria-describedby={noteId}
        className={cn(
          "flex h-8 items-center gap-0.5 rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-bg-sunken)] p-0.5",
          groupClassName
        )}
      >
        {ROLES.map((r) => {
          const meta = ROLE_META[r];
          const isActive = active === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => select(r)}
              disabled={!mounted}
              aria-pressed={isActive}
              // Screen readers spell out "CMDR". The full name leads and the
              // visible short label stays in the name for voice control.
              aria-label={
                meta.shortLabel === meta.label
                  ? undefined
                  : `${meta.label} (${meta.shortLabel})`
              }
              title={`${meta.description} ${ROLE_SWITCH_NOTE}.`}
              className={cn(
                "flex h-full items-center gap-1.5 rounded-[var(--radius-pill)] px-2.5 text-[12px] font-medium transition-colors duration-[120ms]",
                isActive
                  ? "text-[var(--color-foreground)] shadow-[var(--shadow-sm)]"
                  : "text-[var(--color-muted-foreground)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-foreground)]"
              )}
              style={
                isActive
                  ? {
                      backgroundColor: `color-mix(in srgb, ${meta.cssVar} 16%, transparent)`,
                    }
                  : undefined
              }
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full transition-opacity duration-[120ms]",
                  isActive ? "opacity-100" : "opacity-35"
                )}
                style={{ backgroundColor: meta.cssVar }}
              />
              {meta.shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
