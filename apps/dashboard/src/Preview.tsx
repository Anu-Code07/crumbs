import { bundledProducts, HomeHeader, HomeView, type BlockHost, type Layout } from '@crumbs/blocks';
import { useMemo, useState } from 'react';

const products = Object.fromEntries(bundledProducts.map((product) => [product.id, product]));

/** The components the phone runs, in a phone-sized box. Only the host around them differs. */
export function Preview({ layout }: { layout: Layout }) {
  const [note, setNote] = useState('');
  const host = useMemo<BlockHost>(
    () => ({
      products,
      onNavigate: (href) => setNote(`On the phone, this opens ${href}`),
      onCopyCode: (code) =>
        navigator.clipboard.writeText(code).then(
          () => true,
          () => false,
        ),
    }),
    [],
  );

  return (
    <section aria-label="Preview" className="preview">
      <div className="phone">
        <HomeView
          layout={layout}
          host={host}
          topInset={44}
          header={<HomeHeader bagCount={0} />}
          onBlockError={({ blockId, error }) =>
            setNote(`Block "${blockId}" failed: ${error.message}`)
          }
        />
      </div>
      <p role="status">{note}</p>
    </section>
  );
}
