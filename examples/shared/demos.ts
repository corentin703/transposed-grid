import { groups, makePumps, rows, type Pump } from './pumps';

export interface DemoRow {
  dataField: string;
  caption: string;
  group?: string;
  allowSorting?: boolean;
  dimensions?: { pixelHeight: number };
}

export interface Demo {
  id: string;
  title: string;
  rows: DemoRow[];
  groups: { name: string; caption: string; collapsed: boolean }[];
  fixedGroups?: { name: string; caption: string; collapsed: boolean }[];
  makeItems: () => Pump[];
  /** Class setting the `--transposed-table-*` variables. */
  theme?: string;
}

// Drawn here: nothing is loaded from elsewhere.
const drawing = (colour: string) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 64"><rect x="6" y="50" width="84" height="6" fill="#555"/>` +
      `<circle cx="34" cy="32" r="18" fill="${colour}"/><circle cx="34" cy="32" r="6" fill="#fff"/>` +
      `<rect x="30" y="4" width="8" height="12" fill="${colour}"/><rect x="50" y="24" width="34" height="18" fill="#888"/></svg>`,
  );
const PHOTOS = ['#1565c0', '#2e7d32', '#ef6c00'].map(drawing);
const STATUSES = ['Running', 'Standby', 'Fault'];

const makeRichPumps = (count: number) =>
  makePumps(count).map((pump, index) => ({
    ...pump,
    photo: PHOTOS[index % PHOTOS.length] as string,
    status: STATUSES[index % STATUSES.length] as string,
    load: (index * 17) % 101,
    datasheet: `DS-${1000 + index}`,
  }));

const fields = (group: string, label: string, from: number, count: number): DemoRow[] =>
  Array.from({ length: count }, (_, i) => ({ dataField: `f${from + i}`, caption: `${label} ${i + 1}`, group, allowSorting: true }));

const name: DemoRow = { dataField: 'name', caption: 'Name', allowSorting: true };
const photo: DemoRow = { dataField: 'photo', caption: 'Photo', dimensions: { pixelHeight: 80 } };
const status: DemoRow = { dataField: 'status', caption: 'Status', allowSorting: true };

export const demos: [Demo, ...Demo[]] = [
  { id: 'volume', title: 'Large volume', rows, groups, makeItems: () => makePumps() },
  {
    id: 'rich',
    title: 'Rich cells',
    rows: [
      name,
      photo,
      status,
      { dataField: 'load', caption: 'Load', allowSorting: true },
      { dataField: 'datasheet', caption: 'Datasheet' },
      ...fields('measures', 'Measure', 0, 30),
    ],
    groups: [{ name: 'measures', caption: 'Measures', collapsed: false }],
    makeItems: () => makeRichPumps(200),
  },
  {
    id: 'pinned',
    title: 'Pinned groups and theme',
    rows: [
      { ...name, group: 'identity' },
      { ...photo, group: 'identity' },
      { ...status, group: 'identity' },
      ...fields('hydraulics', 'Hydraulics', 0, 15),
      ...fields('electrics', 'Electrics', 15, 15),
    ],
    fixedGroups: [{ name: 'identity', caption: 'Identity', collapsed: false }],
    groups: [
      { name: 'hydraulics', caption: 'Hydraulics', collapsed: false },
      { name: 'electrics', caption: 'Electrics', collapsed: false },
    ],
    makeItems: () => makeRichPumps(30),
    theme: 'theme-ocean',
  },
];

/** The demo named by `?demo=`, the first one by default. */
export const currentDemo = (): Demo =>
  demos.find(({ id }) => id === new URLSearchParams(location.search).get('demo')) ?? demos[0];
