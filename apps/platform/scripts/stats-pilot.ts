import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { analyzeClip } from "../src/lib/boss-stats/video";

// Tiny generated MP4 with a seven-segment scoreboard. No athlete images,
// identifiers, external footage, precomputed stat lines or audio.
export function syntheticClip(scores = ["00012", "00212", "00512", "00612"]) {
  const pixels = Buffer.alloc(160 * 90 * 4 * scores.length);
  const pattern = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];
  const bars = [[3, 1, 15, 5], [15, 4, 5, 11], [15, 16, 5, 12], [3, 26, 15, 5],
    [1, 16, 5, 12], [1, 4, 5, 11], [3, 13, 15, 5]];
  for (const [second, score] of scores.entries()) {
    for (let frame = second * 4; frame < second * 4 + 4; frame++) {
      for (const [i, digit] of [...score].entries()) {
        for (const segment of pattern[Number(digit)]) {
          const [x, y, width, height] = bars[segment.charCodeAt(0) - 97];
          for (let row = y; row < y + height; row++) {
            const offset = (frame * 90 + row) * 160 + [8, 32, 56, 104, 128][i] + x;
            pixels.fill(255, offset, offset + width);
          }
        }
      }
    }
  }
  return execFileSync("ffmpeg", ["-loglevel", "error", "-f", "rawvideo", "-pixel_format", "gray",
    "-video_size", "160x90", "-framerate", "4", "-i", "pipe:0", "-threads", "1",
    "-c:v", "mpeg4", "-q:v", "2", "-movflags", "frag_keyframe+empty_moov", "-f", "mp4", "pipe:1"],
  { input: pixels });
}

async function generate() {
  const clip = syntheticClip();
  const command = await analyzeClip(clip);
  if (!command) throw new Error("Synthetic scoreboard unreadable");
  if (process.argv[2]) writeFileSync(process.argv[2], clip, { flag: "wx" });
  console.log(JSON.stringify(command));
}

if (process.argv[1]?.endsWith("/stats-pilot.ts")) void generate();
