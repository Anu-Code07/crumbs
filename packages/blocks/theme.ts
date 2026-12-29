import type { ThemeName } from './schema';

export type Theme = {
  bg: string;
  ink: string;
  muted: string;
  card: string;
  hero: string;
  /** The disc behind the banner's dessert. */
  heroSoft: string;
  heroInk: string;
  accent: string;
  nav: string;
  countdown: string;
  iconBacking: string;
  stageWarm: string;
  floorWarm: string;
  stageCool: string;
  floorCool: string;
  decoration: 'none' | 'garland' | 'snow';
};

export const themes: Record<ThemeName, Theme> = {
  everyday: {
    bg: '#DCEEFB',
    ink: '#2A1636',
    muted: '#57496B',
    card: '#FFFFFF',
    hero: '#2F62F5',
    heroSoft: '#5C8CFF',
    heroInk: '#FFFFFF',
    accent: '#FFC94A',
    nav: '#2A1636',
    countdown: '#2A1636',
    iconBacking: '#FFE3EC',
    stageWarm: '#FFD0E0',
    floorWarm: '#FFB5CF',
    stageCool: '#D3EDC4',
    floorCool: '#B5DBA2',
    decoration: 'none',
  },
  diwali: {
    bg: '#2B0B33',
    ink: '#FFFFFF',
    muted: '#DCC3E0',
    card: '#4A1C55',
    hero: '#FF4F87',
    heroSoft: '#FF7A6B',
    heroInk: '#2B0B33',
    accent: '#FFB000',
    nav: '#14041A',
    countdown: '#FFB000',
    iconBacking: '#6E2F78',
    stageWarm: '#7A2880',
    floorWarm: '#561660',
    stageCool: '#41307F',
    floorCool: '#2D1F60',
    decoration: 'garland',
  },
  christmas: {
    bg: '#0B3B2C',
    ink: '#FFFFFF',
    muted: '#BFDCCF',
    card: '#17553F',
    hero: '#CF2234',
    heroSoft: '#EE4A55',
    heroInk: '#FFFFFF',
    accent: '#FFD15C',
    nav: '#052219',
    countdown: '#FFD15C',
    iconBacking: '#2B7458',
    stageWarm: '#1F7A59',
    floorWarm: '#F4FAF7',
    stageCool: '#B3202F',
    floorCool: '#F4FAF7',
    decoration: 'snow',
  },
};

/** Text on any accent colour, in every theme. */
export const onAccent = '#2A1636';

export const fonts = {
  medium: 'RethinkSans-Medium',
  bold: 'RethinkSans-Bold',
  extraBold: 'RethinkSans-ExtraBold',
} as const;

export const type = {
  banner: { fontFamily: fonts.extraBold, fontSize: 30, lineHeight: 31, letterSpacing: -1 },
  title: { fontFamily: fonts.extraBold, fontSize: 33, lineHeight: 35, letterSpacing: -1 },
  countdown: { fontFamily: fonts.extraBold, fontSize: 22, lineHeight: 42 },
  statement: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 23 },
  itemName: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22 },
} as const;

export const layout = { screenPadding: 20, blockGap: 16, gridGap: 12, navSpace: 110, touch: 44 } as const;
export const radius = { banner: 28, card: 24, bar: 22, pill: 999 } as const;
