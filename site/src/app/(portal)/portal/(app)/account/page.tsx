import type { Metadata } from "next";
import { AccountForm } from "@/components/portal/account/account-form";
import { AvatarForm } from "@/components/portal/account/avatar-form";
import { MfaDevices } from "@/components/portal/account/mfa-devices";
import { PasswordForm } from "@/components/portal/account/password-form";
import { SignOutButton } from "@/components/portal/auth/sign-out-button";
import { Column, Columns } from "@/components/portal/nav/columns";
import { DETAIL } from "@/components/portal/rows";
import { readPortalEnv } from "@/lib/env";
import { getCurrentUser, getMfaDevices, needsCode } from "@/lib/portal/auth/current-user";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, sortRoles } from "@/lib/portal/roles";

export const metadata: Metadata = {
  title: "Account",
};

export default async function AccountPage() {
  // The layout already checked access, so this is an active person with a portal role.
  const user = await getCurrentUser();
  if (!user) return null;
  const owner = user.roles.includes("owner");
  const [devices, owesCode] = await Promise.all([getMfaDevices(), needsCode()]);

  // Staging shares production's data, and these forms save straight from
  // the browser, so they're turned off there.
  const readOnly = readPortalEnv().appEnv === "staging";

  // An owner's one role covers the rest, so list it alone.
  const roles = owner ? (["owner"] as const) : sortRoles(user.roles);

  return (
    <div className="space-y-12">
      <h1 className="page-title">Account</h1>

      <Columns>
        <Column>
          {/* A disabled fieldset turns off every control inside it. */}
          <fieldset disabled={readOnly} className="min-w-0">
            <AvatarForm userId={user.id} name={user.full_name} avatarPath={user.avatar_path} />
          </fieldset>

          <fieldset disabled={readOnly} className="min-w-0">
            <AccountForm userId={user.id} fullName={user.full_name} />
          </fieldset>

          <dl className="divide-y">
            <div className={DETAIL}>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="truncate">{user.email}</dd>
            </div>
            <div className={DETAIL}>
              <dt className="text-muted-foreground">Your access</dt>
              <dd className="space-y-3">
                {roles.map((role) => (
                  <div key={role}>
                    <p>{ROLE_LABELS[role]}</p>
                    <p className="text-sm text-muted-foreground">{ROLE_DESCRIPTIONS[role]}</p>
                  </div>
                ))}
              </dd>
            </div>
          </dl>
        </Column>

        <Column>
          <section className="space-y-4" aria-labelledby="password-heading">
            <h2 id="password-heading" className="section-title">
              Password
            </h2>
            <fieldset disabled={readOnly} className="min-w-0">
              <PasswordForm email={user.email} />
            </fieldset>
          </section>

          {/* Owners can turn it on, and anyone else who has a device can still manage it. */}
          {(owner || devices.length > 0) && (
            <fieldset disabled={readOnly} className="min-w-0">
              <MfaDevices devices={devices} owner={owner} verified={!owesCode} />
            </fieldset>
          )}
        </Column>
      </Columns>

      <SignOutButton variant="outline" className="w-full sm:w-auto sm:px-6" />
    </div>
  );
}
