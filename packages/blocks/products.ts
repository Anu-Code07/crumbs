export const artNames = [
  'doughnut',
  'eclair',
  'laddoos',
  'kaju-katli',
  'gingerbread',
  'plum-cake',
] as const;
export type ArtName = (typeof artNames)[number];

/** Money is whole paise, so totals never pick up floating-point errors. */
export type Product = {
  id: string;
  name: string;
  pricePaise: number;
  salePricePaise: number | null;
  art: ArtName;
  category: string;
};

/** Shown until the server's products arrive, and whenever the phone is offline. */
export const bundledProducts: Product[] = [
  { id: 'strawberry-ring', name: 'Strawberry ring', pricePaise: 12000, salePricePaise: null, art: 'doughnut', category: 'doughnuts' },
  { id: 'pista-eclair', name: 'Pista éclair', pricePaise: 16000, salePricePaise: null, art: 'eclair', category: 'cakes' },
  { id: 'besan-laddoo', name: 'Besan laddoo', pricePaise: 56000, salePricePaise: 39200, art: 'laddoos', category: 'boxes' },
  { id: 'kaju-katli', name: 'Kaju katli', pricePaise: 70000, salePricePaise: 49000, art: 'kaju-katli', category: 'boxes' },
  { id: 'gingerbread-pal', name: 'Gingerbread pal', pricePaise: 24000, salePricePaise: 19200, art: 'gingerbread', category: 'cookies' },
  { id: 'plum-cake', name: 'Plum cake', pricePaise: 65000, salePricePaise: 52000, art: 'plum-cake', category: 'cakes' },
];

/** Indian digit grouping, done by hand so it doesn't depend on the engine's Intl support. */
export function formatPrice(paise: number): string {
  const rupees = String(Math.floor(paise / 100));
  const rest = paise % 100;
  const head = rupees.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  const grouped = head ? `${head},${rupees.slice(-3)}` : rupees;
  return rest === 0 ? `₹${grouped}` : `₹${grouped}.${String(rest).padStart(2, '0')}`;
}

/** Ids come from the server, so "constructor" must not find JavaScript's own object properties. */
export function findProduct(products: Record<string, Product>, id: string): Product | undefined {
  return Object.hasOwn(products, id) ? products[id] : undefined;
}
