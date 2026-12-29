import type { ComparisonOptions } from '@transposed-grid/core';

let comparison: ComparisonOptions = { reference: 'P1', onlyDifferences: false };
const listeners = new Set<() => void>();

/** The same object until a control changes it. */
export const getComparison = () => comparison;

export function subscribeComparison(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function change(next: ComparisonOptions) {
  comparison = { ...comparison, ...next };
  listeners.forEach((listener) => listener());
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

  const controls = document.createElement('div');
  controls.className = 'controls';
  controls.append(labelled('Reference', select), labelled('Only differences', checkbox, true));
  return controls;
}
