import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { nextAfterSignIn } from "@/lib/auth/after-sign-in";
import { createClient } from "@/lib/supabase/server";

const EMAIL_OTP_TYPES: readonly string[] = ["email", "magiclink", "invite", "recovery", "signup", "email_change"];

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return value !== null && EMAIL_OTP_TYPES.includes(value);
}

/**
 * Finishes a sign-in from an email link. Handles the PKCE code redirect
 * that Supabase's standard email link ends with, which only works in the
 * browser that asked for the link, and a token-hash link, which a custom
 * email template can use to work in any browser.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = nextAfterSignIn(searchParams.get("next"));
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const code = searchParams.get("code");

  const supabase = await createClient();
  let failed = true;

  if (tokenHash && isEmailOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    failed = Boolean(error);
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    failed = Boolean(error);
  }

  // The path alone, since behind a tunnel the server doesn't know its own public address.
  redirect(failed ? "/login?error=link" : next);
}
