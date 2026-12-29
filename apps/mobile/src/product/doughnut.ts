export const flavours = {
  strawberry: { label: 'Strawberry', icing: '#FF7FB0' },
  pista: { label: 'Pista', icing: '#8CCB6A' },
  chocolate: { label: 'Chocolate', icing: '#6B3524' },
} as const;

export type Flavour = keyof typeof flavours;
export const flavourNames = Object.keys(flavours) as Flavour[];

export type Bites = 0 | 1 | 2 | 3;
export const MAX_BITES = 3;

/** After the last bite, the next tap brings a fresh doughnut. */
export const nextBites = (bites: Bites): Bites => ((bites + 1) % (MAX_BITES + 1)) as Bites;

export const describeDoughnut = (flavour: Flavour, bites: Bites) =>
  `${flavours[flavour].label} doughnut, ${
    bites === 0 ? 'whole' : `${bites} of ${MAX_BITES} bites taken`
  }`;
