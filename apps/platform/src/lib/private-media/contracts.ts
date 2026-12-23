import { isRecord, uuid } from "../communications/input";

export const MEDIA_BUCKET = "boss-private-media";
export const mediaPurposes = ["photos_videos", "public_profile", "promotional_media"] as const;
export type MediaPurpose = typeof mediaPurposes[number];
export const mediaMimeTypes = ["image/jpeg", "image/png", "video/mp4"] as const;
export type MediaMime = typeof mediaMimeTypes[number];
export type MediaListing = {
  id: string;
  name: string;
  consents: MediaPurpose[];
  items: { id: string; mime: MediaMime; status: "awaiting_scan" | "available" | "blocked"; createdAt: string }[];
};
export type MediaCommand = {
  p_action: "opt_in" | "withdraw" | "upload_intent" | "upload_complete" | "access" | "remove";
  p_person: string;
  p_media?: string;
  p_purpose?: MediaPurpose;
  p_mime?: MediaMime;
  p_size?: number;
  p_sha256?: string;
};
export type MediaClient = {
  rpc(name: "boss_wave2_media", args: MediaCommand): PromiseLike<{ data: unknown; error: { code?: string } | null }>;
};
export type MediaReadClient = {
  rpc(name: "boss_wave2_media_read"): PromiseLike<{ data: unknown; error: unknown }>;
};

export function isMediaMime(value: unknown): value is MediaMime {
  return mediaMimeTypes.some(type => type === value);
}

export function mediaPurpose(value: unknown): value is MediaPurpose {
  return mediaPurposes.some(purpose => purpose === value);
}

export function mediaExtension(mime: MediaMime) {
  return { "image/jpeg": "jpg", "image/png": "png", "video/mp4": "mp4" }[mime];
}

export function expectedMediaPath(person: string, media: string, mime: MediaMime) {
  return `${person}/${media}.${mediaExtension(mime)}`;
}

// Both policy references stay unset. "remove" only hides a file from BOSS
// views. Only synthetic copies support local redaction and erasure exercises.
export const mediaPolicy = Object.freeze({ redaction: null, permanentRemoval: null });

export function mediaControl(form: FormData): MediaCommand | null {
  for (const key of ["action", "person", "purpose", "media"]) {
    if (form.getAll(key).length > 1) return null;
  }
  const action = form.get("action");
  const person = form.get("person");
  if (!uuid(person)) return null;
  if (action === "remove" && !form.has("purpose")) {
    const media = form.get("media");
    return uuid(media) ? { p_action: action, p_person: person, p_media: media } : null;
  }
  if ((action === "opt_in" || action === "withdraw") && !form.has("media")) {
    const purpose = form.get("purpose");
    return mediaPurpose(purpose) ? { p_action: action, p_person: person, p_purpose: purpose } : null;
  }
  return null;
}

// The same subject-locked RPC checks current authority, audits each change,
// and withdraws all private files. Never report success on an opposite receipt.
export async function applyMediaControl(client: MediaClient, command: MediaCommand) {
  const action = command.p_action;
  if (action !== "remove" && action !== "opt_in" && action !== "withdraw") return false;
  if (!uuid(command.p_person) || (action === "remove"
    ? !uuid(command.p_media) || command.p_purpose !== undefined
    : !mediaPurpose(command.p_purpose) || command.p_media !== undefined)) return false;
  const { data, error } = await client.rpc("boss_wave2_media", command);
  if (error || !isRecord(data)) return false;
  return action === "remove"
    ? data.media_id === command.p_media && data.status === "removed"
    : data.authorized === (action === "opt_in");
}

export function projectMediaRead(value: unknown): MediaListing[] | null {
  if (!isRecord(value) || !Array.isArray(value.subjects)) return null;
  return value.subjects.flatMap((subject): MediaListing[] => {
    if (!isRecord(subject) || !uuid(subject.id) || typeof subject.name !== "string" ||
        !Array.isArray(subject.items) || !Array.isArray(subject.consents)) return [];
    const items = subject.items.flatMap((item): MediaListing["items"] => {
      if (!isRecord(item) || !uuid(item.id) || !isMediaMime(item.mime) || typeof item.created_at !== "string" ||
          !Number.isFinite(Date.parse(item.created_at)) ||
          (item.status !== "awaiting_scan" && item.status !== "available" && item.status !== "blocked")) return [];
      return [{ id: item.id, mime: item.mime, status: item.status, createdAt: item.created_at }];
    });
    const consents = subject.consents.filter(mediaPurpose);
    return [{ id: subject.id, name: subject.name, consents, items: consents.includes("photos_videos") ? items : [] }];
  });
}
