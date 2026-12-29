import type { Metadata } from "next";
import { AccountForm } from "@/components/account/account-form";
import { AvatarForm } from "@/components/account/avatar-form";
import { MfaDevices } from "@/components/account/mfa-devices";
import { PasswordForm } from "@/components/account/password-form";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { NarrowPage } from "@/components/nav/app-shell";
import { ThemePicker } from "@/components/settings/theme-picker";
import { getCurrentUser, getMfaDevices, needsCode } from "@/lib/auth/current-user";
import { financeRoleLabel } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "Account",
};

/** One line of the details: the label, then the value. */
const DETAIL = "grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-4 py-4";

export default async function AccountPage() {
  // The layout already checked access, so the user is active with a finance role.
  const user = await getCurrentUser();
  if (!user) return null;
  const owner = user.roles.includes("owner");
  const [devices, owesCode] = await Promise.all([getMfaDevices(), needsCode()]);

  return (
    <NarrowPage className="space-y-12">
      <h1 className="page-title">Account</h1>

      <AvatarForm userId={user.id} name={user.full_name} avatarPath={user.avatar_path} />

      <dl className="divide-y">
        <div className={DETAIL}>
          <dt className="text-muted-foreground">Email</dt>
          <dd className="truncate">{user.email}</dd>
        </div>
        <div className={DETAIL}>
          <dt className="text-muted-foreground">Role</dt>
          <dd>{financeRoleLabel(user.roles)}</dd>
        </div>
      </dl>

      <AccountForm userId={user.id} fullName={user.full_name} />

      <section className="space-y-4" aria-labelledby="password-heading">
        <h2 id="password-heading" className="section-title">
          Password
        </h2>
        <PasswordForm email={user.email} />
      </section>

      {/* Owners can turn it on, and anyone else who has a device can still manage it. */}
      {(owner || devices.length > 0) && (
        <MfaDevices devices={devices} owner={owner} verified={!owesCode} />
      )}

      {/* Everyone else picks it in Settings, which requesters can't open. */}
      {user.role === "member" && (
        <ThemePicker userId={user.id} />
      )}

      <SignOutButton variant="outline" className="w-full sm:w-auto sm:px-6" />
    </NarrowPage>
  );
}
