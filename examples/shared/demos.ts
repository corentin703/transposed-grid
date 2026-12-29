import { groups, makePumps, rows, type Pump } from './pumps';

export interface DemoRow {
  dataField: string;
  caption: string;
  group?: string;
  allowSorting?: boolean;
  comparable?: boolean;
  editing?: { allowUpdating?: boolean };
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
  /** Adds the comparison controls, and compares the items. */
  compares?: boolean;
  /** Adds the save and cancel buttons, and lets values be edited. */
  edits?: boolean;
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

// Mostly the same pump, so that what differs stands out.
const makeVariants = (count: number): Pump[] =>
  Array.from({ length: count }, (_, i) => ({
    ref: `P${i + 1}`,
    name: `Pump ${i + 1}`,
    model: 'CP-200',
    power: i % 3 === 1 ? 18.5 : 15,
    flow: i % 4 === 1 ? 130 : 120,
    head: 32,
    noise: i % 7 === 3 ? 72 : 68,
    material: i % 5 === 2 ? 'Stainless steel' : 'Cast iron',
    seal: 'Ceramic',
    weight: i % 5 === 2 ? 91 : 84,
    protection: 'IP55',
    voltage: 400,
    frequency: 50,
  }));

const spec = (dataField: string, caption: string, group: string): DemoRow => ({
  dataField,
  caption,
  group,
  allowSorting: true,
});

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
  {
    id: 'comparison',
    title: 'Comparison',
    rows: [
      { ...name, comparable: false },
      spec('model', 'Model', 'performance'),
      spec('power', 'Power (kW)', 'performance'),
      spec('flow', 'Flow (m³/h)', 'performance'),
      spec('head', 'Head (m)', 'performance'),
      spec('noise', 'Noise (dB)', 'performance'),
      spec('material', 'Material', 'construction'),
      spec('seal', 'Seal', 'construction'),
      spec('weight', 'Weight (kg)', 'construction'),
      spec('protection', 'Protection', 'construction'),
      spec('voltage', 'Voltage (V)', 'electrics'),
      spec('frequency', 'Frequency (Hz)', 'electrics'),
    ],
    groups: [
      { name: 'performance', caption: 'Performance', collapsed: false },
      { name: 'construction', caption: 'Construction', collapsed: false },
      { name: 'electrics', caption: 'Electrics', collapsed: false },
    ],
    makeItems: () => makeVariants(40),
    compares: true,
  },
  {
    id: 'editing',
    title: 'Editing',
    rows: [
      { ...name, editing: { allowUpdating: false } },
      spec('power', 'Power (kW)', 'performance'),
      spec('flow', 'Flow (m³/h)', 'performance'),
      spec('head', 'Head (m)', 'performance'),
      spec('material', 'Material', 'construction'),
      spec('seal', 'Seal', 'construction'),
      spec('inStock', 'In stock', 'construction'),
    ],
    groups: [
      { name: 'performance', caption: 'Performance', collapsed: false },
      { name: 'construction', caption: 'Construction', collapsed: false },
    ],
    makeItems: () => makeVariants(30).map((pump, i) => ({ ...pump, inStock: i % 3 !== 0 })),
    edits: true,
  },
];

/** The demo named by `?demo=`, the first one by default. */
export const currentDemo = (): Demo =>
  demos.find(({ id }) => id === new URLSearchParams(location.search).get('demo')) ?? demos[0];
