import type { EditingOptions, EditionResult, EditionValidationEvent } from '@transposed-grid/core';
import { announce } from './navigation';

const plural = (count: number) => `${count} item${count === 1 ? '' : 's'}`;

/** What the demo accepts, and what it says once saved. */
export const editing: EditingOptions = {
  allowUpdating: true,
  onValidate: (event: EditionValidationEvent) => {
    if (event.dataField !== 'power' || (typeof event.value === 'number' && event.value > 0)) return;
    event.isValid = false;
    event.message = 'Power must be positive';
  },
  onSave: (result: EditionResult) => announce(`${plural(result.updated.length)} saved`),
};

/** For the headless adapters, which bring no toolbar: the web component has its own. */
export function editingControls(actions: { save(): void; cancel(): void }) {
  const button = (textContent: string, onclick: () => void) =>
    Object.assign(document.createElement('button'), { type: 'button', textContent, onclick });
  const controls = document.createElement('div');
  controls.className = 'controls';
  controls.append(
    button('Save', () => actions.save()),
    button('Cancel', () => actions.cancel()),
  );
  return controls;
}
