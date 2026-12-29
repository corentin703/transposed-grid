import type { Group, Row } from './types.js';

export interface RowSection {
  /** Absent for rows without a group. */
  group?: Group;
  fixed: boolean;
  rows: Row[];
}

/** Ungrouped rows first, then fixed groups, then the others, each in order of first appearance. */
export function arrangeRows(rows: readonly Row[], groups: readonly Group[], fixedGroups: readonly Group[]): RowSection[] {
  const ungrouped: RowSection = { fixed: true, rows: [] };
  const sections = new Map<string, RowSection>();

  for (const row of rows) {
    const fixedGroup = fixedGroups.find((group) => group.name === row.group);
    const group = fixedGroup ?? groups.find((candidate) => candidate.name === row.group);
    if (!group) {
      ungrouped.rows.push(row);
      continue;
    }
    const section = sections.get(group.name) ?? { group, fixed: fixedGroup !== undefined, rows: [] };
    section.rows.push(row);
    sections.set(group.name, section);
  }

  const all = [...sections.values()];
  return [ungrouped, ...all.filter((section) => section.fixed), ...all.filter((section) => !section.fixed)];
}
