import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { MAX_DOCUMENT_BYTES } from "../registration/documents";

// Synthetic basketball pilot. The scoreboard strip spans the top 32 rows
// of a 160 x 90 frame. Three digits show our score and two the last shooter.
// Each reading must repeat. A jump, unreadable overlay or partial clip
// cannot safely be attributed to a player.
const frameSize = 160 * 32;
const maxFrames = 240;
const segmentMasks = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
const centers = [[10, 3], [17, 9], [17, 22], [10, 28], [3, 22], [3, 9], [10, 15]];

function digit(frame: Uint8Array, x: number) {
  let mask = 0;
  for (const [bit, [dx, y]] of centers.entries()) {
    let brightness = 0;
    for (let row = y - 1; row <= y + 1; row++) {
      const i = row * 160 + x + dx;
      brightness += frame[i - 1] + frame[i] + frame[i + 1];
    }
    if (brightness > 9 * 175) mask |= 1 << bit;
    else if (brightness > 9 * 80) return null;
  }
  const value = segmentMasks.indexOf(mask);
  return value < 0 ? null : value;
}

export type Shot = { at_ms: number; jersey: string; points: number };

export function readScoreboard(frames: Uint8Array): Shot[] | null {
  if (!frames.length || frames.length % frameSize || frames.length > maxFrames * frameSize) return null;
  const shots: Shot[] = [];
  let score: number | undefined;
  let last: string | undefined;
  let confirmed = false;
  for (let offset = 0; offset < frames.length; offset += frameSize) {
    const frame = frames.subarray(offset, offset + frameSize);
    const digits = [8, 32, 56, 104, 128].map(x => digit(frame, x));
    if (digits.includes(null)) return null;
    const reading = digits.join("");
    if (last !== reading) {
      if (last && !confirmed) return null;
      last = reading;
      confirmed = false;
      continue;
    }
    if (confirmed) continue;
    confirmed = true;
    const current = Number(reading.slice(0, 3));
    if (score !== undefined && current !== score) {
      const points = current - score;
      if (points < 1 || points > 3) return null;
      shots.push({
        at_ms: (offset / frameSize - 1) * 250,
        jersey: reading.slice(3).replace(/^0(?=[1-9])/, ""), points,
      });
    }
    score = current;
  }
  return confirmed && shots.length ? shots : null;
}

// Only this optional route needs FFmpeg. Use pipes, no external inputs,
// restricted codecs, a wall clock timeout and bounded output. Read one extra
// frame so a long clip fails rather than silently returning partial totals.
let decoding = false;
async function decode(bytes: Uint8Array): Promise<Buffer | null> {
  if (decoding) throw new Error("Decoder busy");
  decoding = true;
  try {
    return await new Promise((resolve, reject) => {
      const decoder = spawn("ffmpeg", [
        "-nostdin", "-loglevel", "error", "-xerror", "-max_alloc", "33554432",
        "-protocol_whitelist", "pipe", "-codec_whitelist", "h264,mpeg4,aac",
        "-threads", "1", "-max_pixels", "2073600", "-f", "mov", "-i", "pipe:0",
        "-map", "0:v:0", "-an", "-sn", "-dn", "-filter_threads", "1",
        "-vf", "fps=4,scale=160:90,crop=160:32:0:0,format=gray",
        "-frames:v", String(maxFrames + 1), "-threads", "1", "-f", "rawvideo", "pipe:1",
      ], { env: { PATH: process.env.PATH, LANG: "C", NODE_ENV: process.env.NODE_ENV }, stdio: ["pipe", "pipe", "ignore"], timeout: 12_000, killSignal: "SIGKILL" });
      const chunks: Buffer[] = [];
      let size = 0;
      decoder.on("error", reject);
      decoder.stdin.on("error", () => { /* Decode result handled by close. */ });
      decoder.stdout.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > maxFrames * frameSize) decoder.kill("SIGKILL");
        else chunks.push(chunk);
      });
      decoder.on("close", code => resolve(code === 0 && size <= maxFrames * frameSize ? Buffer.concat(chunks) : null));
      decoder.stdin.end(bytes);
    });
  } finally {
    decoding = false;
  }
}

export async function analyzeClip(bytes: Uint8Array) {
  if (bytes.length < 16 || bytes.length > MAX_DOCUMENT_BYTES ||
      new DataView(bytes.buffer, bytes.byteOffset).getUint32(4) !== 0x66747970) return null;
  const frames = await decode(bytes);
  const shots = frames && readScoreboard(frames);
  if (!shots) return null;
  return { action: "upload", sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length, shots };
}
