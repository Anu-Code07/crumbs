import { blockSchema, type Block } from '@crumbs/blocks/schema';
import { useState } from 'react';
import { catalog } from './blockCatalog';
import { FieldInput } from './FieldInput';
import { errorFor, setIn } from './fields';

type Props = { block: Block; onEdit(block: Block): void };

/**
 * Only valid blocks reach the draft. Anything else waits here with an error beside it,
 * so the preview, the saved draft and a future Publish never see a broken block.
 */
export function BlockEditor({ block, onEdit }: Props) {
  const [pending, setPending] = useState<{ base: Block; value: object } | null>(null);
  // Undo swaps the block underneath us, and what was half-typed no longer applies.
  const value = pending?.base === block ? pending.value : block;
  const issues = blockSchema.safeParse(value).error?.issues ?? [];

  const change = (path: string, next: unknown) => {
    const edited = setIn(value, path, next);
    const parsed = blockSchema.safeParse(edited);
    setPending(parsed.success ? null : { base: block, value: edited });
    if (parsed.success) onEdit(parsed.data);
  };

  return (
    <div className="editor">
      {catalog[block.type].fields.map((field) => (
        <FieldInput
          key={field.path}
          field={field}
          value={value}
          error={errorFor(field, issues)}
          onChange={(next) => change(field.path, next)}
        />
      ))}
      {issues.length > 0 && <p className="hint">The preview keeps the last version that worked.</p>}
    </div>
  );
}
