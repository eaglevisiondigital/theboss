import { createHash } from "node:crypto";
import {
  configuredProviders, deliverViaProvider, type ChannelProviders, type ExternalChannel,
  type RecipientLookup, type SendStatus,
} from "./providers";
import { renderNotificationEmail, type NotificationCategory } from "./templates";

export type OperationalMessage = Readonly<{
  requestId: string;
  recipientId: string;
  organizationId: string;
  channel: ExternalChannel;
} & (
  | { template: "registration-document"; dueOn: string }
  | { template: "registration-decision" }
  | { template: "schedule-change"; eventId: string }
  | { template: "team-message"; threadId: string }
)>;

type Template = OperationalMessage["template"];
const categories: Record<Template, NotificationCategory> = {
  "registration-document": "registration",
  "registration-decision": "registration",
  "schedule-change": "events",
  "team-message": "communications",
};

function copy(message: OperationalMessage) {
  const org = message.organizationId;
  const family = `/app/registrations?view=family&org=${org}`;
  switch (message.template) {
    case "registration-document": {
      const day = message.dueOn;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || new Date(day).toISOString().slice(0, 10) !== day) {
        throw new Error("Invalid registration deadline.");
      }
      return { title: "Registration reminder", summary: `A document is due on ${day}. Open Registrations to review it.`, destination: family };
    }
    case "registration-decision":
      return { title: "Registration update", summary: "Open Registrations to see the decision.", destination: family };
    case "schedule-change":
      return { title: "Schedule change", summary: "An event changed. Check your calendar before you leave.", destination: `/app/calendar?org=${org}&event=${message.eventId}` };
    case "team-message":
      return { title: "Team message", summary: "You have a new team message. Sign in to read it.", destination: `/app/messages?org=${org}&thread=${message.threadId}` };
  }
}

export type SendReceipt = Readonly<{
  key: string;
  channel: ExternalChannel;
  template: Template;
  status: SendStatus;
  at: number;
}>;
export type OperationalConfig = Readonly<{
  enabled: Readonly<Record<ExternalChannel, boolean>>;
  providers: ChannelProviders;
  resolve: RecipientLookup;
  platformOrigin: string;
}>;

const defaults: OperationalConfig = {
  enabled: { email: false, sms: false },
  providers: configuredProviders,
  resolve: async () => null,
  platformOrigin: "",
};

// One dispatcher per local queue. Its log never holds message copy, addresses,
// credentials or provider replies. No external queue or sender is installed.
export function operationalDispatcher(config: OperationalConfig = defaults) {
  const log: SendReceipt[] = [];
  const requests = new Map<string, Promise<SendReceipt>>();

  async function send(message: OperationalMessage, key: string): Promise<SendReceipt> {
    const { channel, template, requestId, recipientId, organizationId } = message;
    let status: SendStatus = "disabled";
    if (config.enabled[channel] === true && Object.hasOwn(categories, template)) {
      const scope = Object.freeze({ channel, requestId, recipientId, organizationId, category: categories[template] });
      status = await deliverViaProvider(scope, key, () => {
        const input = copy(message);
        return { email: renderNotificationEmail(input, config.platformOrigin), sms: `BOSS. ${input.summary}` };
      }, config.providers, config.resolve);
    }
    const receipt = Object.freeze({ key, channel, template, status, at: Date.now() });
    log.push(receipt);
    return receipt;
  }

  function dispatch(message: OperationalMessage) {
    const { organizationId, recipientId, requestId, channel, template } = message;
    const identity = JSON.stringify([organizationId, recipientId, requestId, channel, template]);
    const key = "boss-operational:" + createHash("sha256").update(identity).digest("hex");
    const prior = requests.get(key);
    if (prior) return prior;
    const pending = send(Object.freeze({ ...message }), key);
    requests.set(key, pending);
    return pending;
  }

  return { dispatch, history: () => log.slice() };
}

// Standalone reminder calls retain their own receipt. Batch processors can retain
// history explicitly without a process-wide store of previous recipients.
export function dispatchOperational(message: OperationalMessage) {
  return operationalDispatcher().dispatch(message);
}
