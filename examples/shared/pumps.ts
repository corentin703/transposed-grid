/** Fictitious, reproducible data: no random, no real-world source. */
export type Pump = { ref: string; name: string } & Record<string, string | number | boolean>;

const FIELDS = 200;
const PER_GROUP = 20;

export const groups = Array.from({ length: FIELDS / PER_GROUP }, (_, i) => ({
  name: `g${i}`,
  caption: `Group ${i + 1}`,
  collapsed: false,
}));

export const rows = [
  { dataField: 'name', caption: 'Name', allowSorting: true },
  ...Array.from({ length: FIELDS }, (_, i) => ({
    dataField: `f${i}`,
    allowSorting: true,
    caption: `Field ${i}`,
    group: `g${Math.floor(i / PER_GROUP)}`,
  })),
];

export function makePumps(count = 10_000): Pump[] {
  return Array.from({ length: count }, (_, index) => {
    const pump: Pump = { ref: `P${index + 1}`, name: `Pump ${index + 1}` };
    for (let field = 0; field < FIELDS; field++) pump[`f${field}`] = (index * 31 + field * 7) % 1000;
    return pump;
  });
}
