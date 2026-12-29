import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

type Bag = { count: number; productIds: readonly string[]; add(productId: string): void };

const BagContext = createContext<Bag | null>(null);

/** Held in memory only: the bag empties when the app closes. */
export function BagProvider({ children }: { children: ReactNode }) {
  const [productIds, setProductIds] = useState<string[]>([]);
  const bag = useMemo<Bag>(
    () => ({
      count: productIds.length,
      productIds,
      add: (productId) => setProductIds((ids) => [...ids, productId]),
    }),
    [productIds],
  );
  return <BagContext.Provider value={bag}>{children}</BagContext.Provider>;
}

export function useBag(): Bag {
  const bag = useContext(BagContext);
  if (!bag) throw new Error('useBag needs a BagProvider above it');
  return bag;
}
