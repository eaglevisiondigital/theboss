import { parseWatchSource } from "../engage-video/source";

export const bucket = "fundraiser-media";
const extensions = new Map([["image/jpeg","jpg"], ["image/png","png"], ["video/mp4","mp4"]]);

export function uploadName(file: Pick<File,"type"|"size">) {
  const ext = extensions.get(file.type);
  if (!ext || file.size <= 0 || file.size > 50 * 1024 * 1024) return null;
  return crypto.randomUUID().replaceAll("-", "") + "." + ext;
}

export function mediaReference(method: string, input: string) {
  const value = input.trim();
  if (method === "youtube") {
    const source = parseWatchSource(value);
    const id = source?.provider === "YouTube" && source.sourceUrl.split("/watch?v=")[1];
    return id ? {kind:"youtube", value:id} : null;
  }
  if (method === "assist" && value.length <= 1024 &&
      (/^https:\/\/(drive\.google\.com|www\.dropbox\.com)\/[^\s<>\\]+$/.test(value) ||
       /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value))) return {kind:"assist", value};
  return null;
}

export async function uploadMedia(file: File,
  save: (kind: string, value: string) => Promise<boolean>,
  send: (key: string, file: File) => Promise<boolean>) {
  const key = uploadName(file);
  if (!key) return "invalid";
  try {
    if (!await save("prepare",key)) return "denied";
    if (!await send(key,file)) return "assist";
    return await save("attach",key) ? "saved" : "assist";
  } catch { return "assist"; }
}
