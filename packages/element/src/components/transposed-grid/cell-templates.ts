import type { CellTemplateProps, CellTemplateResult, Row } from '../../types.js';

export interface TemplatedCell {
  host: HTMLElement;
  template: NonNullable<Row['cellTemplate']>;
  props: CellTemplateProps;
}

interface Mounted {
  template: TemplatedCell['template'];
  data: CellTemplateProps['data'];
  destructor?: () => void;
}

/** A template is application code: its failure must not take the grid down. */
function safely<T>(call: () => T): T | undefined {
  try {
    return call();
  } catch (error) {
    console.error(error);
    return undefined;
  }
}

/** Fills the templated cells on screen, and tells templates when their cell goes. */
export class CellTemplates {
  private readonly mounted = new Map<HTMLElement, Mounted>();

  sync(cells: TemplatedCell[]) {
    const onScreen = new Set(cells.map((cell) => cell.host));
    for (const host of this.mounted.keys()) {
      if (!onScreen.has(host)) this.unmount(host);
    }

    for (const cell of cells) {
      const current = this.mounted.get(cell.host);
      if (current?.template === cell.template && current.data === cell.props.data) continue;
      this.unmount(cell.host);
      this.mount(cell);
    }
  }

  clear() {
    for (const host of this.mounted.keys()) this.unmount(host);
  }

  private mount({ host, template, props }: TemplatedCell) {
    const result: CellTemplateResult = safely(() => template(props));
    const entry: Mounted = { template, data: props.data };
    this.mounted.set(host, entry);

    if (!result) {
      host.textContent = String(props.value ?? '');
    } else if (result instanceof HTMLElement) {
      host.replaceChildren(result);
    } else {
      host.replaceChildren(result.element);
      entry.destructor = result.destructor;
      // Every object has a `constructor`: only the one the template wrote counts.
      if (Object.prototype.hasOwnProperty.call(result, 'constructor')) safely(() => result.constructor?.(host));
    }
  }

  private unmount(host: HTMLElement) {
    const entry = this.mounted.get(host);
    if (!entry) return;
    this.mounted.delete(host);
    safely(() => entry.destructor?.());
    host.replaceChildren();
  }
}
