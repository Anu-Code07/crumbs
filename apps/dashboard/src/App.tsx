import { themeNames, type BlockType, type ThemeName } from '@crumbs/blocks/schema';
import { themes } from '@crumbs/blocks/theme';
import { useEffect, useReducer, useState } from 'react';
import { catalog, newBlock, screenTypes } from './blockCatalog';
import { BlockList } from './BlockList';
import { everyBlock, reduce, start } from './draft';
import { examples } from './examples';
import { Preview } from './Preview';
import { loadDraft, saveDraft } from './storage';

const themeLabels: Record<ThemeName, string> = {
  everyday: 'Everyday',
  diwali: 'Diwali',
  christmas: 'Christmas',
};

export function App(_props: { server: null }) {
  const [history, dispatch] = useReducer(reduce, null, () =>
    start(loadDraft() ?? examples.everyday),
  );
  const [saved, setSaved] = useState(true);
  const layout = history.present;

  useEffect(() => setSaved(saveDraft(layout)), [layout]);

  const add = (type: BlockType, parent?: string) => {
    const usedIds = everyBlock(layout).map((block) => block.id);
    const block = newBlock(type, usedIds, new Date());
    dispatch(parent ? { type: 'add', block, parent } : { type: 'add', block });
  };

  return (
    <>
      <header>
        <h1>Home screen</h1>
        <span role="status">
          {saved ? 'Draft saved in this browser' : 'This browser won’t save the draft'}
        </span>
        <button
          className="pill"
          disabled={history.past.length === 0}
          onClick={() => dispatch({ type: 'undo' })}
        >
          Undo
        </button>
      </header>
      <main>
        <div className="blocks">
          <BlockList layout={layout} dispatch={dispatch} onAdd={add} />
          <section aria-label="Add a block">
            <h2>Add a block</h2>
            <div className="choices">
              {screenTypes.map((type) => (
                <button
                  key={type}
                  className="pill"
                  aria-label={`Add ${catalog[type].name}`}
                  onClick={() => add(type)}
                >
                  {catalog[type].name}
                </button>
              ))}
            </div>
          </section>
        </div>
        <Preview layout={layout} />
        <div className="settings">
          <section aria-label="Theme">
            <h2>Theme</h2>
            <div className="themes">
              {themeNames.map((theme) => (
                <button
                  key={theme}
                  aria-pressed={layout.theme === theme}
                  style={{ background: themes[theme].hero, color: themes[theme].heroInk }}
                  onClick={() => dispatch({ type: 'theme', theme })}
                >
                  {themeLabels[theme]}
                </button>
              ))}
            </div>
          </section>
          <section aria-label="Start from an example">
            <h2>Start from an example</h2>
            <p className="hint">Replaces every block. Undo brings yours back.</p>
            <div className="choices">
              {themeNames.map((name) => (
                <button
                  key={name}
                  className="pill"
                  onClick={() => dispatch({ type: 'replace', layout: examples[name] })}
                >
                  {themeLabels[name]} home
                </button>
              ))}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
