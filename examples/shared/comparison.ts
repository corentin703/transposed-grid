import type { ComparisonOptions, SelectionOptions, SelectionPosition } from 'transposed-grid-core';

let comparison: ComparisonOptions = { reference: 'P1', onlyDifferences: false };
const listeners = new Set<() => void>();
let selected: ReadonlySet<unknown> = new Set();
let selectedOnly = false;
let shown: { from: readonly unknown[]; items: unknown[] } | undefined;

/** The same object until a control changes it. */
export const getComparison = () => comparison;

export function subscribeComparison(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

const notify = () => listeners.forEach((listener) => listener());

function change(next: ComparisonOptions) {
  comparison = { ...comparison, ...next };
  notify();
}

/** To call with the selected items whenever the selection changes. */
export function select(items: readonly { ref?: unknown }[]) {
  selected = new Set(items.map((item) => item.ref));
  shown = undefined;
  notify();
}

let selection: SelectionOptions<{ ref: string }> = {
  mode: 'multiple',
  position: 'top',
  onSelectionChange: (event) => select(event.selectedItems),
};

/** The same object until a control changes it. */
export const getSelection = () => selection;

/** The selected items when asked for them alone, all of them otherwise. The same array until that changes. */
export function shownItems<T extends { ref: string }>(all: readonly T[]): readonly T[] {
  if (!selectedOnly || selected.size === 0) return all;
  if (shown?.from !== all) shown = { from: all, items: all.filter((item) => selected.has(item.ref)) };
  return shown.items as T[];
}

function labelled(text: string, control: HTMLElement, controlFirst = false) {
  const label = document.createElement('label');
  label.append(...(controlFirst ? [control, ` ${text}`] : [`${text} `, control]));
  return label;
}

/** The reference and the filter, as plain controls above the grid. */
export function comparisonControls(references: { value: string; text: string }[]) {
  const select = document.createElement('select');
  select.append(...references.map(({ value, text }) => new Option(text, value)));
  select.addEventListener('change', () => change({ reference: select.value }));

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.addEventListener('change', () => change({ onlyDifferences: checkbox.checked }));

  const only = document.createElement('input');
  only.type = 'checkbox';
  only.addEventListener('change', () => {
    selectedOnly = only.checked;
    notify();
  });

  const position = document.createElement('select');
  position.append(new Option('Top', 'top'), new Option('Bottom', 'bottom'), new Option('Both', 'both'));
  position.addEventListener('change', () => {
    selection = { ...selection, position: position.value as SelectionPosition };
    notify();
  });

  const controls = document.createElement('div');
  controls.className = 'controls';
  controls.append(labelled('Reference', select), labelled('Only differences', checkbox, true), labelled('Selected only', only, true), labelled('Checkboxes', position));
  return controls;
}
