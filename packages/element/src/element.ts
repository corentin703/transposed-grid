import {
  canvasAttributes,
  cellAttributes,
  createTransposedGrid,
  headerAttributes,
  rowAttributes,
  viewportAttributes,
  type DimensionSettings,
  type GridOptions,
  type GridWindow,
  type Group,
  type GroupToggledEvent,
  type Row,
  type TransposedGrid,
  type WindowRow,
} from '@transposed-grid/core';
import { applyAttributes, observeViewport } from '@transposed-grid/core/dom';
import { injectStyle } from './style.js';

type Item = Record<string, unknown>;

/** Plain attributes of the previous component, still accepted. */
const ATTRIBUTES: Record<string, [string, (value: string | null) => unknown]> = {
  'primary-key': ['primaryKey', (value) => value ?? undefined],
  height: ['height', (value) => value ?? undefined],
  striped: ['striped', (value) => value !== 'false'],
  'table-class': ['tableClass', (value) => value ?? undefined],
};
const LABELS = ['aria-label', 'aria-labelledby'];

const PROPERTIES = [
  'rows',
  'items',
  'primaryKey',
  'groups',
  'fixedGroups',
  'height',
  'striped',
  'defaultDimensions',
  'headerDimensions',
  'tableClass',
] as const;

interface RenderedRow {
  element: HTMLElement;
  header: HTMLElement;
  cells: Map<string, HTMLElement>;
}

// Importing the module must not require a DOM (server rendering).
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- stands in for HTMLElement without a DOM
const Base = (typeof HTMLElement === 'undefined' ? class {} : HTMLElement) as typeof HTMLElement;

export class TransposedGridElement extends Base {
  declare rows?: Row[];
  declare items?: Item[];
  declare primaryKey?: string;
  declare groups?: Group[];
  declare fixedGroups?: Group[];
  declare height?: string;
  declare striped?: boolean;
  declare defaultDimensions?: DimensionSettings;
  declare headerDimensions?: DimensionSettings;
  declare tableClass?: string;

  private readonly values: Record<string, unknown> = {};
  private readonly rendered = new Map<string, RenderedRow>();
  private grid?: TransposedGrid<Item>;
  private viewport?: HTMLElement;
  private canvas?: HTMLElement;
  private disconnectViewport?: () => void;
  private scheduled = false;
  private syncing = false;
  private sizedByProperty = false;
  private tableClasses: string[] = [];

  static observedAttributes = [...Object.keys(ATTRIBUTES), ...LABELS];

  static {
    for (const name of PROPERTIES) {
      Object.defineProperty(this.prototype, name, {
        configurable: true,
        get(this: TransposedGridElement) {
          return this.values[name];
        },
        set(this: TransposedGridElement, value: unknown) {
          if (this.values[name] === value) return;
          this.values[name] = value;
          this.schedule();
        },
      });
    }
  }

  attributeChangedCallback(attribute: string, _previous: string | null, value: string | null): void {
    const known = ATTRIBUTES[attribute];
    if (!known) {
      this.schedule();
      return;
    }
    const [property, read] = known;
    (this as unknown as Record<string, unknown>)[property] = read(value);
  }

  connectedCallback(): void {
    // A property set before registration sits on the instance and would hide the accessor.
    for (const name of PROPERTIES) {
      if (!Object.prototype.hasOwnProperty.call(this, name)) continue;
      const own = this as unknown as Record<string, unknown>;
      const value = own[name];
      Reflect.deleteProperty(own, name);
      own[name] = value;
    }

    injectStyle(this.getRootNode() as Document | ShadowRoot);
    if (!this.viewport) {
      this.viewport = document.createElement('div');
      this.canvas = document.createElement('div');
      this.viewport.append(this.canvas);
      this.append(this.viewport);
    }
    this.sync();
    this.observe();
  }

  disconnectedCallback(): void {
    this.disconnectViewport?.();
    this.disconnectViewport = undefined;
  }

  redraw(): Promise<void> {
    this.sync();
    return Promise.resolve();
  }

  private schedule(): void {
    if (this.scheduled) return;
    this.scheduled = true;
    queueMicrotask(() => {
      if (this.scheduled) this.sync();
    });
  }

  private sync(): void {
    this.scheduled = false;
    if (!this.viewport) return;
    if (this.height !== undefined || this.sizedByProperty) this.style.height = this.height ?? '';
    this.sizedByProperty = this.height !== undefined;

    const items = this.items ?? [];
    if (!this.primaryKey && items.length === 0) return;
    const options: GridOptions<Item> = {
      rows: this.rows,
      items,
      primaryKey: this.primaryKey ?? '',
      groups: this.groups,
      fixedGroups: this.fixedGroups,
      defaultDimensions: this.defaultDimensions,
      headerDimensions: this.headerDimensions,
      onGroupToggled: (event) => this.announceToggle(event),
    };

    // The grid notifies from setOptions; this method renders by itself, once.
    this.syncing = true;
    try {
      if (this.grid) {
        this.grid.setOptions(options);
      } else {
        this.grid = createTransposedGrid(options);
        this.grid.subscribe(() => void (this.syncing || this.render()));
        this.observe();
      }
    } catch (error) {
      // Invalid data must not break the host page: keep the last valid state.
      console.error(error);
      return;
    } finally {
      this.syncing = false;
    }
    this.render();
  }

  private observe(): void {
    if (!this.grid || !this.viewport || !this.isConnected || this.disconnectViewport) return;
    this.disconnectViewport = observeViewport(this.viewport, this.grid);
  }

  private announceToggle(event: GroupToggledEvent): void {
    const announced = new CustomEvent('groupToggled', { detail: event, bubbles: true, composed: true, cancelable: true });
    const before = !event.collapsed;
    if (!this.dispatchEvent(announced)) event.collapsed = before;
  }

  private render(): void {
    if (!this.grid || !this.viewport || !this.canvas) return;
    const window = this.grid.getWindow();

    applyAttributes(this.viewport, viewportAttributes(window));
    const tableClasses = this.tableClass?.split(' ').filter(Boolean) ?? [];
    this.viewport.classList.remove(...this.tableClasses);
    this.viewport.classList.add(...tableClasses);
    this.tableClasses = tableClasses;
    for (const label of LABELS) {
      const value = this.getAttribute(label);
      if (value === null) this.viewport.removeAttribute(label);
      else this.viewport.setAttribute(label, value);
    }
    applyAttributes(this.canvas, canvasAttributes(window));

    const wanted = new Set(window.rows.map((row) => row.id));
    for (const [id, row] of this.rendered) {
      if (wanted.has(id)) continue;
      row.element.remove();
      this.rendered.delete(id);
    }
    window.rows.forEach((row, position) => {
      const target = this.renderRow(window, row);
      placeAt(this.canvas as HTMLElement, target, position);
    });

    this.dispatchEvent(new CustomEvent('contentRendered', { bubbles: true, composed: true }));
  }

  private renderRow(window: GridWindow<Item>, row: WindowRow): HTMLElement {
    let entry = this.rendered.get(row.id);
    if (!entry) {
      const element = document.createElement('div');
      const header = document.createElement('div');
      element.append(header);
      entry = { element, header, cells: new Map() };
      this.rendered.set(row.id, entry);
    }
    const { element, header, cells } = entry;
    applyAttributes(element, rowAttributes(window, row));
    applyAttributes(header, headerAttributes(window, row));
    this.renderHeader(header, row);

    const columns = row.kind === 'field' ? window.columns : [];
    const wanted = new Set(columns.map((column) => String(column.key)));
    for (const [key, cell] of cells) {
      if (wanted.has(key)) continue;
      cell.remove();
      cells.delete(key);
    }
    columns.forEach((column, position) => {
      const key = String(column.key);
      let cell = cells.get(key);
      if (!cell) {
        cell = document.createElement('div');
        cells.set(key, cell);
      }
      applyAttributes(cell, cellAttributes(row, column, this.striped ?? true));
      setText(cell, column.item[row.dataField ?? '']);
      placeAt(element, cell, position + 1);
    });

    return element;
  }

  private renderHeader(header: HTMLElement, row: WindowRow): void {
    if (row.kind === 'field') {
      setText(header, row.caption);
      return;
    }
    let button = header.querySelector('button');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.addEventListener('click', () => this.grid?.toggleGroup(row.group ?? ''));
      header.replaceChildren(button);
    }
    button.setAttribute('aria-expanded', String(!row.collapsed));
    setText(button, `${row.collapsed ? '▸' : '▾'} ${row.caption}`);
  }
}

// textContent only: data is never interpreted as markup.
function setText(element: HTMLElement, value: unknown): void {
  const text = value === undefined || value === null ? '' : String(value);
  if (element.textContent !== text) element.textContent = text;
}

// Moves only what is out of place, so that the focused element is left alone.
function placeAt(parent: HTMLElement, child: HTMLElement, position: number): void {
  if (parent.children[position] !== child) parent.insertBefore(child, parent.children[position] ?? null);
}

export function defineCustomElements(): void {
  if (typeof customElements === 'undefined' || customElements.get('transposed-grid')) return;
  customElements.define('transposed-grid', TransposedGridElement);
}
