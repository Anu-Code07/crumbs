import { bundledProducts, pickLayout } from '@crumbs/blocks';
import { parseLayout, themeNames, type BlockType, type ThemeName } from '@crumbs/blocks/schema';
import { themes } from '@crumbs/blocks/theme';
import { useEffect, useReducer, useRef, useState } from 'react';
import { catalog, newBlock, screenTypes } from './blockCatalog';
import { BlockList } from './BlockList';
import { everyBlock, reduce, start } from './draft';
import { examples } from './examples';
import { Preview } from './Preview';
import { PublishPanel } from './PublishPanel';
import { sameLayout, type Server } from './server';
import { loadDraft, saveDraft, toDocument } from './storage';
import { EVERYONE, RolloutPicker } from './Rollout';
import { usePublishing } from './usePublishing';

const themeLabels: Record<ThemeName, string> = {
  everyday: 'Everyday',
  diwali: 'Diwali',
  christmas: 'Christmas',
};

const products = Object.fromEntries(bundledProducts.map((product) => [product.id, product]));
const nothing = { products, onNavigate: () => {}, onCopyCode: async () => false };

export function App({ server }: { server: Server | null }) {
  const publishing = usePublishing(server);
  const [draft] = useState(loadDraft);
  const [history, dispatch] = useReducer(reduce, draft ?? examples.everyday, start);
  const [saved, setSaved] = useState(true);
  const [percent, setPercent] = useState(EVERYONE);
  const layout = history.present;

  // Until the first edit there is no draft, only a starting point, so nothing is saved.
  const edited = useRef(draft !== null);
  if (history.past.length > 0) edited.current = true;
  useEffect(() => {
    if (edited.current) setSaved(saveDraft(layout));
  }, [layout]);

  const { published, signedIn, busy } = publishing;
  const live = published?.versions.find(({ number }) => number === published.liveNumber);
  const isLive = live !== undefined && sameLayout(live.layout, toDocument(layout));
  // The first time we learn what is live, start from it, unless there is work in progress.
  const checkedLive = useRef(false);
  useEffect(() => {
    if (!published || checkedLive.current) return;
    checkedLive.current = true;
    const parsed = live && parseLayout(live.layout);
    if (parsed?.ok && !edited.current) dispatch({ type: 'open', layout: parsed.layout });
  }, [published, live]);

  // The app would refuse a layout that shows nothing, for example one empty group.
  const showsNothing = pickLayout([toDocument(layout)], nothing) === null;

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
          {!saved
            ? 'This browser won’t save the draft'
            : !published
              ? edited.current
                ? 'Draft saved in this browser'
                : 'Editing a sample'
              : isLive
                ? published.rollout
                  ? `Live on ${published.rollout.percent}% of phones`
                  : 'Live on phones'
                : live
                  ? 'Unpublished changes'
                  : 'Not published yet'}
        </span>
        <button
          className="pill"
          disabled={history.past.length === 0}
          onClick={() => dispatch({ type: 'undo' })}
        >
          Undo
        </button>
        {signedIn && live && <RolloutPicker percent={percent} onChange={setPercent} />}
        {signedIn && (
          <button
            className="publish"
            disabled={busy || !published || isLive || showsNothing}
            title={showsNothing ? 'Every group is empty, so phones would show nothing' : undefined}
            onClick={() => publishing.publish(layout, live ? percent : EVERYONE)}
          >
            Publish
          </button>
        )}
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
          {server && (
            <PublishPanel
              publishing={publishing}
              onEdit={(layout) => dispatch({ type: 'replace', layout })}
            />
          )}
        </div>
      </main>
    </>
  );
}
