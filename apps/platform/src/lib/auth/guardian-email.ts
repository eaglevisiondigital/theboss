export const guardianEmailPath = "/app/account/guardian-email";
export const guardianEmailCallback = "/auth/guardian-email/callback";

export const guardianConsentFields = {
  enrollment: "I agree to use my verified email for guardian enrollment.",
  fundraising: "I agree to receive fundraising communications.",
  marketing: "I agree to receive marketing communications.",
  sms: "I agree to receive SMS messages.",
} as const;

type GuardianConsentField = keyof typeof guardianConsentFields;
export type GuardianConsentChoices = Record<GuardianConsentField, boolean>;
const consentFields = Object.keys(guardianConsentFields) as GuardianConsentField[];
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type GuardianEmailAuth = {
  signInWithOtp(input: {
    email: string;
    options: { shouldCreateUser: boolean; emailRedirectTo: string };
  }): PromiseLike<{ error: unknown }>;
};

export type GuardianEmailRpc = {
  rpc(name: "boss_guardian_email", args: {
    p_action: "verify" | "read" | "save";
    p_choices?: GuardianConsentChoices;
    p_request_id?: string;
  }): PromiseLike<{ data: unknown; error: unknown }>;
};

export function parseGuardianEmailRequest(form: URLSearchParams | null) {
  if (!form || [...form.keys()].some(name => name !== "email" && name !== "purpose")) return null;
  const email = form.get("email")?.trim();
  const purpose = form.get("purpose");
  if (
    !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    form.getAll("purpose").length !== 1 || (purpose !== "enroll" && purpose !== "recover")
  ) return null;
  return { email, purpose } as const;
}

export async function startGuardianEmail(
  auth: GuardianEmailAuth,
  input: NonNullable<ReturnType<typeof parseGuardianEmailRequest>>,
  origin: string,
) {
  return auth.signInWithOtp({
    email: input.email,
    options: {
      shouldCreateUser: input.purpose === "enroll",
      emailRedirectTo: new URL(guardianEmailCallback, origin).href,
    },
  });
}

type GuardianEmailExchange = {
  exchangeCodeForSession(code: string): PromiseLike<{
    data: { user: { email_confirmed_at?: string } | null };
    error: unknown;
  }>;
  signOut(options: { scope: "local" }): PromiseLike<unknown>;
};

export async function completeGuardianEmail(
  auth: GuardianEmailExchange,
  rpc: GuardianEmailRpc,
  code: string,
): Promise<boolean> {
  const { data, error } = await auth.exchangeCodeForSession(code);
  if (error || !data.user) return false;

  if (data.user.email_confirmed_at) {
    try {
      const result = await rpc.rpc("boss_guardian_email", { p_action: "verify" });
      if (!result.error && guardianEmailVerified(result.data)) return true;
    } catch {
      // A verified email session without a provenance record cannot complete.
    }
  }
  await auth.signOut({ scope: "local" });
  return false;
}

export function guardianEmailCode(params: URLSearchParams): string | null {
  const code = params.get("code");
  return code && params.getAll("code").length === 1 && /^[A-Za-z0-9_-]{16,256}$/.test(code) ? code : null;
}

export function parseGuardianConsentRequest(form: URLSearchParams | null) {
  if (!form || [...form.keys()].some(name =>
    (name !== "request_id" && !consentFields.includes(name as GuardianConsentField)) ||
    form.getAll(name).length !== 1
  )) return null;
  const requestId = form.get("request_id");
  if (!requestId || !uuid.test(requestId)) return null;
  if (consentFields.some(name => form.has(name) && form.get(name) !== "yes")) return null;
  const choices: GuardianConsentChoices = {
    enrollment: form.has("enrollment"),
    fundraising: form.has("fundraising"),
    marketing: form.has("marketing"),
    sms: form.has("sms"),
  };
  return { requestId, choices };
}

export function guardianEmailVerified(value: unknown): boolean {
  return typeof value === "object" && value !== null && "verified" in value && value.verified === true;
}

export function readGuardianConsentChoices(value: unknown): GuardianConsentChoices | null {
  if (!guardianEmailVerified(value) || !value || typeof value !== "object" || !("choices" in value)) return null;
  const choices = value.choices;
  if (!choices || typeof choices !== "object" || !consentFields.every(name =>
    name in choices && typeof (choices as Record<string, unknown>)[name] === "boolean"
  )) return null;
  return {
    enrollment: (choices as GuardianConsentChoices).enrollment,
    fundraising: (choices as GuardianConsentChoices).fundraising,
    marketing: (choices as GuardianConsentChoices).marketing,
    sms: (choices as GuardianConsentChoices).sms,
  };
}
