import { useId } from 'react';
import type { Field, Option } from './blockCatalog';
import { fromLocalInput, getIn, toLocalInput } from './fields';

type Props = {
  field: Field;
  value: object;
  error: string | null;
  onChange(next: unknown): void;
};

export function FieldInput({ field, value, error, onChange }: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  const current = getIn(value, field.path);
  const message = error && (
    <p id={errorId} className="error" role="alert">
      {error}
    </p>
  );

  if (field.kind === 'checks') {
    const chosen = current as string[];
    const toggle = (option: string) =>
      onChange(chosen.includes(option) ? chosen.filter((v) => v !== option) : [...chosen, option]);
    return (
      <fieldset aria-describedby={error ? errorId : undefined}>
        <legend>{field.label}</legend>
        {field.options.map((option) => (
          <label key={option.value} className="check">
            <input
              type="checkbox"
              checked={chosen.includes(option.value)}
              onChange={() => toggle(option.value)}
            />
            {option.label}
          </label>
        ))}
        {message}
      </fieldset>
    );
  }

  const text = String(current ?? '');
  const shared = {
    id,
    'aria-invalid': error !== null,
    'aria-describedby': error ? errorId : undefined,
  };
  return (
    <div className="field">
      <label htmlFor={id}>{field.label}</label>
      {field.kind === 'select' ? (
        <select {...shared} value={text} onChange={(e) => onChange(e.target.value)}>
          {withCurrent(field.options, text).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : field.kind === 'date' ? (
        <input
          {...shared}
          type="datetime-local"
          value={toLocalInput(text)}
          onChange={(e) => onChange(fromLocalInput(e.target.value))}
        />
      ) : (
        <input
          {...shared}
          value={text}
          autoComplete="off"
          onChange={(e) =>
            onChange(field.kind === 'code' ? e.target.value.toUpperCase() : e.target.value)
          }
        />
      )}
      {message}
    </div>
  );
}

/** A layout made elsewhere may use a value we don't list. Show it instead of silently changing it. */
const withCurrent = (options: Option[], current: string): Option[] =>
  options.some((option) => option.value === current)
    ? options
    : [{ value: current, label: current }, ...options];
