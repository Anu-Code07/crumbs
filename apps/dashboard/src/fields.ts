import type { z } from 'zod';
import type { Field } from './blockCatalog';

type Tree = Record<string, unknown>;

export const getIn = (value: object, path: string): unknown =>
  path.split('.').reduce<unknown>((at, key) => (at as Tree | undefined)?.[key], value);

/** Copies only the objects along the path. */
export function setIn(value: object, path: string, next: unknown): object {
  const [key = '', ...rest] = path.split('.');
  const child = (value as Tree)[key];
  return { ...value, [key]: rest.length ? setIn(child as object, rest.join('.'), next) : next };
}

type Issue = z.core.$ZodIssue;

/** The schema decides what is wrong. This only says it in words an editor would use. */
export function errorFor(field: Field, issues: Issue[]): string | null {
  const issue = issues.find(({ path }) => `${path.join('.')}.`.startsWith(`${field.path}.`));
  if (!issue) return null;
  if (field.kind === 'code') return 'Use 3 to 12 capital letters or numbers';
  if (field.kind === 'date') return 'Pick a date and time';
  if (field.kind === 'checks') return 'Pick at least one';
  if (issue.code === 'too_big') return `Use ${issue.maximum} characters or fewer`;
  if (issue.code === 'too_small') return 'This can’t be empty';
  return issue.message;
}

/** The date input wants local time without a zone; the layout stores an exact moment. */
export function toLocalInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function fromLocalInput(local: string): string {
  const date = new Date(local);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}
