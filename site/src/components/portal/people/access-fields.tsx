import { CHECK_ROW } from "@/components/portal/choices";
import { Checkbox } from "@/components/portal/ui/checkbox";
import { Label } from "@/components/portal/ui/label";
import { contactForm } from "@/content/site";
import { ACCESS_GROUPS, offeredRoles } from "@/lib/portal/people/access";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, type AppRole } from "@/lib/portal/roles";

/** The first box, for focusing when nothing is picked. */
export function firstAccessId(idPrefix: string): string {
  return `${idPrefix}-${ACCESS_GROUPS[0].roles[0]}`;
}

/**
 * What someone can do, asked one app at a time. Each box is a role, and
 * they stack. Owner isn't here, since it covers both apps at once.
 */
export function AccessFields({
  idPrefix,
  picked,
  held = [],
  notes = {},
  invalid = false,
  describedBy,
  onToggle,
}: {
  idPrefix: string;
  picked: readonly AppRole[];
  /** The roles they have now, so one that isn't offered anymore still shows. */
  held?: readonly AppRole[];
  /** A line under a role about what picking it does. */
  notes?: Partial<Record<AppRole, string>>;
  invalid?: boolean;
  describedBy?: string;
  onToggle: (role: AppRole, on: boolean) => void;
}) {
  return (
    <div className="space-y-6">
      {ACCESS_GROUPS.map((group) => (
        <div
          key={group.app}
          role="group"
          aria-labelledby={`${idPrefix}-${group.app}`}
          aria-describedby={describedBy}
          className="space-y-1"
        >
          <p id={`${idPrefix}-${group.app}`} className="pt-1 font-semibold">
            {group.title}
          </p>
          {offeredRoles(group.roles, { held, messagesOn: contactForm }).map((role) => {
            const id = `${idPrefix}-${role}`;
            const note = notes[role];
            return (
              <Label key={role} htmlFor={id} className={CHECK_ROW}>
                <Checkbox
                  id={id}
                  className="mt-0.5"
                  checked={picked.includes(role)}
                  aria-invalid={invalid ? true : undefined}
                  aria-labelledby={`${id}-title`}
                  aria-describedby={`${id}-description${note ? ` ${id}-note` : ""}`}
                  onCheckedChange={(checked) => onToggle(role, checked === true)}
                />
                <span className="min-w-0 space-y-0.5">
                  <span id={`${id}-title`} className="block text-base font-medium">
                    {ROLE_LABELS[role]}
                  </span>
                  <span id={`${id}-description`} className="block text-sm text-muted-foreground">
                    {ROLE_DESCRIPTIONS[role]}
                  </span>
                  {note && (
                    <span id={`${id}-note`} className="block pt-1 text-sm text-foreground">
                      {note}
                    </span>
                  )}
                </span>
              </Label>
            );
          })}
        </div>
      ))}
    </div>
  );
}
