export type CountdownParts = {
  tiles: [string, string, string];
  label: string;
  done: boolean;
};

const MAX_HOURS = 99;

const two = (n: number) => String(n).padStart(2, '0');
const unit = (n: number, name: string) => `${n} ${name}${n === 1 ? '' : 's'}`;

/** `now` is passed in, so this is a pure function and tests need no fake clock. */
export function countdownParts(endsAt: string, now: number): CountdownParts {
  const total = Math.max(0, Math.floor((Date.parse(endsAt) - now) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  if (hours > MAX_HOURS) {
    const days = Math.floor(hours / 24);
    const rest = hours % 24;
    return {
      tiles: [`${days}d`, `${two(rest)}h`, `${two(minutes)}m`],
      label: `${unit(days, 'day')} ${unit(rest, 'hour')} ${unit(minutes, 'minute')}`,
      done: false,
    };
  }
  return {
    tiles: [two(hours), two(minutes), two(seconds)],
    label: `${unit(hours, 'hour')} ${unit(minutes, 'minute')} ${unit(seconds, 'second')}`,
    done: total === 0,
  };
}
