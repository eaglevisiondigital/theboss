import { fanScores, type FanFrame, type FanPolicy } from "@/lib/games/fan-scoreboard";

// Server-side only. Refresh the authorization and the score together for every new frame.
export function FanScoreboard({ frame, policy }: { frame: FanFrame; policy?: FanPolicy }) {
  const sides = fanScores(frame, policy);
  if (!sides) return null;
  return <section className="coordination-card" aria-label="Scoreboard">
    <dl aria-live="polite" aria-atomic="true">
      {sides.map((side, index) => <div key={index}>
        <dt>{side.label}</dt>
        <dd>{side.score}</dd>
      </div>)}
    </dl>
  </section>;
}
