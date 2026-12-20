import type { EmailAcceptance, EmailFailure, EmailProvider } from "./email";
import type { EmailTemplate, NotificationCategory } from "./templates";

export type ExternalChannel = "email" | "sms";
export type SmsRequest = Readonly<{ to: string; idempotencyKey: string; text: string }>;
export interface SmsProvider {
  readonly supportsIdempotency: boolean;
  send(request: SmsRequest): Promise<EmailAcceptance | EmailFailure>;
}

type ProviderSlot<C extends ExternalChannel, Adapter> = Readonly<{
  enabled: boolean;
  provider: { id: string; configurationId: string; adapter: Adapter } | null;
  // Server-held references to reviewed decisions. A change of provider invalidates the release.
  approval: {
    channel: C;
    providerId: string;
    configurationId: string;
    policyId: string;
    consentPolicyId: string;
    releaseId: string;
  } | null;
}>;
export type ChannelProviders = Readonly<{
  email: ProviderSlot<"email", EmailProvider>;
  sms: ProviderSlot<"sms", SmsProvider>;
}>;

export const configuredProviders: ChannelProviders = Object.freeze({
  email: Object.freeze({ enabled: false, provider: null, approval: null }),
  sms: Object.freeze({ enabled: false, provider: null, approval: null }),
});

export type DeliveryScope = Readonly<{
  requestId: string;
  organizationId: string;
  recipientId: string;
  category: NotificationCategory;
  channel: ExternalChannel;
}>;
export type CurrentRecipient = DeliveryScope & Readonly<{
  sourceAuthorized: boolean;
  preferenceEnabled: boolean;
  consent: "granted" | "withdrawn" | "unknown";
  consentPolicyId: string;
  verifiedDestination: string | null;
}>;
export type RecipientLookup = (scope: DeliveryScope) => Promise<CurrentRecipient | null>;
export type SendStatus = "disabled" | "suppressed" | "failed" | "sent";

function reference(id: string | undefined): id is string {
  return typeof id === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(id);
}

function released(channel: ExternalChannel, slot: ChannelProviders[ExternalChannel]) {
  const { provider, approval } = slot;
  return slot.enabled === true && approval?.channel === channel &&
    !!provider && reference(provider.id) && provider.id === approval.providerId &&
    reference(provider.configurationId) && provider.configurationId === approval.configurationId &&
    reference(approval.policyId) && reference(approval.consentPolicyId) && reference(approval.releaseId);
}

// The resolver reads current server records for the exact queued work. No caller-supplied
// destination, preference override or fallback from one channel to the other.
export async function deliverViaProvider(
  scope: DeliveryScope,
  idempotencyKey: string,
  render: () => { email: EmailTemplate; sms: string },
  providers: ChannelProviders,
  resolve: RecipientLookup,
): Promise<SendStatus> {
  const { channel } = scope;
  if (channel !== "email" && channel !== "sms") return "disabled";
  const slot = providers[channel];
  if (!released(channel, slot)) return "disabled";
  try {
    const current = await resolve(scope);
    if (providers[channel] !== slot || !released(channel, slot)) return "disabled";
    if (!current || current.requestId !== scope.requestId || current.organizationId !== scope.organizationId ||
      current.recipientId !== scope.recipientId || current.channel !== channel || current.category !== scope.category ||
      current.sourceAuthorized !== true || current.preferenceEnabled !== true || current.consent !== "granted" ||
      current.consentPolicyId !== slot.approval?.consentPolicyId) return "suppressed";
    const to = current.verifiedDestination;
    if (typeof to !== "string" || to.length > 254 || !(channel === "email"
      ? /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/
      : /^\+[1-9]\d{7,14}$/).test(to)) return "suppressed";
    const content = render();
    const result = channel === "email"
      ? await providers.email.provider?.adapter.send({ to, idempotencyKey, template: content.email })
      : await providers.sms.provider?.adapter.send({ to, idempotencyKey, text: content.sms });
    // Sent means the provider accepted it. Delivery requires separate evidence.
    return result?.accepted === true && result.providerReference?.trim() && result.providerReference.length <= 200
      ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
