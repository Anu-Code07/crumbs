import type { Published } from './server';
import type { Publishing } from './usePublishing';

export const EVERYONE = 100;
const steps = [10, 25, 50, EVERYONE];
const nameOf = (percent: number) => (percent === EVERYONE ? 'everyone' : `${percent}%`);

/** How far a new version goes at first. */
export function RolloutPicker(props: { percent: number; onChange(percent: number): void }) {
  return (
    <select
      aria-label="Publish to"
      value={props.percent}
      onChange={(event) => props.onChange(Number(event.target.value))}
    >
      {steps.map((percent) => (
        <option key={percent} value={percent}>
          To {nameOf(percent)}
        </option>
      ))}
    </select>
  );
}

/** Shown while a version is on only some phones: widen it, or stop. */
export function Rollout({
  published,
  publishing,
}: {
  published: Published;
  publishing: Publishing;
}) {
  const { rollout, liveNumber } = published;
  if (!rollout) return null;
  const { percent, fallbackNumber } = rollout;
  return (
    <div className="rollout">
      <p>
        {`Version ${liveNumber} is on ${percent}% of phones. The rest have version ${fallbackNumber}.`}
      </p>
      <p className="hint">Their results count from the start of this rollout.</p>
      <div className="choices">
        {steps
          .filter((step) => step > percent)
          .map((step) => (
            <button
              key={step}
              className="pill"
              disabled={publishing.busy}
              onClick={() => publishing.setRollout(step)}
            >
              Widen to {nameOf(step)}
            </button>
          ))}
        <button
          className="pill"
          disabled={publishing.busy}
          onClick={() => publishing.rollBack(fallbackNumber)}
        >
          Stop
        </button>
      </div>
    </div>
  );
}
