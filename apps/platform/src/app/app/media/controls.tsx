"use client";

import { useActionState, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { isMediaMime, mediaExtension, mediaPurposes, type MediaListing } from "@/lib/private-media/contracts";
import { updatePrivateMedia } from "./actions";

const labels = {
  photos_videos: "Private photos and videos",
  public_profile: "Public profile media",
  promotional_media: "Promotional media",
};
const itemStatus = { awaiting_scan: "Awaiting safety review", available: "Available privately", blocked: "Unavailable" };

export function MediaControls({ subject }: { subject: MediaListing }) {
  const [message, save, pending] = useActionState(updatePrivateMedia, "");
  const [fileMessage, setFileMessage] = useState("");
  const [working, setWorking] = useState(false);
  const currentUpload = useRef<string | null>(null);
  const router = useRouter();

  async function fileAction(event: FormEvent<HTMLFormElement>, item?: MediaListing["items"][number]) {
    event.preventDefault();
    if (working) return;
    const form = event.currentTarget;
    const file = new FormData(form).get("file");
    if (!item && (!(file instanceof File) || !isMediaMime(file.type) || !file.size)) {
      setFileMessage("Choose a JPEG image, PNG image or MP4 video.");
      return;
    }
    const id = item?.id ?? (currentUpload.current ??= crypto.randomUUID());
    setWorking(true);
    setFileMessage("");
    try {
      const response = await fetch("/app/media/file", {
        method: "POST",
        headers: {
          "x-media-person": subject.id,
          "x-media-id": id,
          "x-media-operation": item ? "download" : "upload",
          ...(!item && file instanceof File ? { "content-type": file.type } : {}),
        },
        body: !item && file instanceof File ? file : undefined,
      });
      if (!response.ok) throw new Error("Media unavailable");
      if (item) {
        const url = URL.createObjectURL(await response.blob());
        const link = document.createElement("a");
        link.href = url;
        link.download = `private-media.${mediaExtension(item.mime)}`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 0);
        setFileMessage("Private download requested.");
      } else {
        currentUpload.current = null;
        form.reset();
        setFileMessage("The private upload was received.");
        router.refresh();
      }
    } catch {
      setFileMessage("This media request is unavailable.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <section>
      <h2>{subject.name}</h2>
      <p>Uploading media is optional. Profile and promotional preferences are recorded separately. This workspace stores files privately.</p>
      <ul>
        {mediaPurposes.map(purpose => {
          const allowed = subject.consents.includes(purpose);
          return (
            <li key={purpose}>
              <form action={save} className="fundraising-form">
                <input name="person" type="hidden" value={subject.id} />
                <input name="purpose" type="hidden" value={purpose} />
                <button className="button button-outline" name="action" value={allowed ? "withdraw" : "opt_in"} disabled={pending}>
                  {allowed ? "Withdraw permission for" : "Allow"} {labels[purpose].toLowerCase()}
                </button>
              </form>
            </li>
          );
        })}
      </ul>
      {subject.consents.includes("photos_videos") && (
        <form onSubmit={event => void fileAction(event)} className="fundraising-form">
          <label>Private photo or video
            <input name="file" type="file" accept="image/jpeg,image/png,video/mp4" required onChange={() => { currentUpload.current = null; }} />
          </label>
          <button className="button button-primary" disabled={working}>Upload privately</button>
        </form>
      )}
      {subject.items.length > 0 && <ul>
        {subject.items.map(item => (
          <li key={item.id}>
            <p>{item.mime === "video/mp4" ? "Video" : "Photo"} from <time dateTime={item.createdAt}>{item.createdAt.slice(0, 10)}</time>. {itemStatus[item.status]}.</p>
            {item.status === "available" && subject.consents.includes("photos_videos") && (
              <form onSubmit={event => void fileAction(event, item)}>
                <button className="button button-outline" disabled={working}>Download privately</button>
              </form>
            )}
            <form action={save}>
              <input name="person" type="hidden" value={subject.id} />
              <input name="media" type="hidden" value={item.id} />
              <button className="button button-outline" name="action" value="remove" disabled={pending}>Remove from BOSS views</button>
            </form>
          </li>
        ))}
      </ul>}
      <p role="status">{message}</p>
      <p role="status">{fileMessage}</p>
    </section>
  );
}
