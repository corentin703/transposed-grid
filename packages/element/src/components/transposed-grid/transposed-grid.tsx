import { Component, Element, Event, h, Host, Method, Prop, State, type EventEmitter } from '@stencil/core';
import {
  canvasAttributes,
  cellAttributes,
  createTransposedGrid,
  headerAttributes,
  rowAttributes,
  viewportAttributes,
  type ComparisonOptions,
  type DimensionSettings,
  type ElementAttributes,
  type FieldWindowRow,
  type GridWindow,
  type Group,
  type GroupToggledEvent,
  type TransposedGrid,
  type WindowRow,
} from '@transposed-grid/core';
import { observeViewport } from '@transposed-grid/core/dom';
import type { Row } from '../../types.js';
import { CellTemplates, type TemplatedCell } from './cell-templates';

type Item = Record<string, unknown>;

/** JSX names the class attribute `class`. */
const toProps = ({ className, ...attributes }: ElementAttributes) => ({ ...attributes, class: className });

@Component({
  tag: 'transposed-grid',
  styleUrl: 'transposed-grid.css',
})
export class TransposedGridComponent {
  @Element() host!: HTMLElement;

  @Prop() rows?: Row[];
  @Prop() items?: Record<string, unknown>[];
  @Prop() primaryKey?: string;
  @Prop() groups?: Group[];
  @Prop() fixedGroups?: Group[];
  /** For inferred rows: whether they can be sorted. */
  @Prop() allowSorting?: boolean;
  /** Marks what differs from a reference item. */
  @Prop() comparison?: ComparisonOptions;
  @Prop() defaultDimensions?: DimensionSettings;
  @Prop() headerDimensions?: DimensionSettings;
  @Prop() height?: string;
  @Prop() striped = true;
  @Prop() tableClass?: string;
  /** The label names the inner grid, which is what gets the focus. */
  @Prop({ attribute: 'aria-label' }) label?: string;
  @Prop({ attribute: 'aria-labelledby' }) labelledBy?: string;

  /** Cancel it to keep the group as it was. */
  @Event() groupToggled!: EventEmitter<GroupToggledEvent>;
  @Event() contentRendered!: EventEmitter<void>;
  /** Cancel it to keep the click from sorting. */
  @Event() headerClick!: EventEmitter<{ row: Row }>;

  /** Bumped when the visible part of the grid changes, to render again. */
  @State() revision = 0;

  private grid?: TransposedGrid<Item>;
  private viewport?: HTMLElement;
  private stopObserving?: () => void;
  private applyingOptions = false;
  private stale = false;
  private waitingForRender: (() => void)[] = [];
  private readonly templates = new CellTemplates();
  /** Templated cells of the current rendering, in the order of their `data-template` attribute. */
  private templated: Omit<TemplatedCell, 'host'>[] = [];

  connectedCallback() {
    this.observe();
    // Back in the document: templates were released when it left.
    if (this.grid) this.renderAgain();
  }

  disconnectedCallback() {
    this.stopObserving?.();
    this.stopObserving = undefined;
    this.templates.clear();
  }

  componentWillRender() {
    this.stale = false;
    this.applyOptions();
  }

  componentDidRender() {
    this.mountTemplates();
    this.observe();
    // Measuring the viewport may have asked for another pass: callers wait for that one.
    if (!this.stale) this.waitingForRender.splice(0).forEach((resolve) => resolve());
    if (this.grid) this.contentRendered.emit();
  }

  /** Renders again, templates included, and resolves once done. */
  @Method()
  redraw(): Promise<void> {
    this.templates.clear();
    return new Promise((resolve) => {
      this.waitingForRender.push(resolve);
      this.renderAgain();
    });
  }

  private applyOptions() {
    if (!this.primaryKey && !this.items?.length) return;
    const options = {
      rows: this.rows,
      items: this.items ?? [],
      primaryKey: this.primaryKey ?? '',
      groups: this.groups,
      fixedGroups: this.fixedGroups,
      allowSorting: this.allowSorting,
      comparison: this.comparison,
      defaultDimensions: this.defaultDimensions,
      headerDimensions: this.headerDimensions,
      onGroupToggled: (event: GroupToggledEvent) => this.announceToggle(event),
    };

    // We are already rendering: the grid must not ask for another pass.
    this.applyingOptions = true;
    try {
      if (this.grid) {
        this.grid.setOptions(options);
      } else {
        this.grid = createTransposedGrid<Item>(options);
        this.grid.subscribe(() => {
          if (!this.applyingOptions) this.renderAgain();
        });
      }
    } catch (error) {
      // Invalid data must not break the host page: keep the last valid state.
      console.error(error);
    } finally {
      this.applyingOptions = false;
    }
  }

  private mountTemplates() {
    const hosts = this.viewport?.querySelectorAll<HTMLElement>('[data-template]') ?? [];
    this.templates.sync(
      Array.from(hosts, (host) => ({
        host,
        ...(this.templated[Number(host.dataset.template)] as Omit<TemplatedCell, 'host'>),
      })),
    );
  }

  private renderAgain() {
    this.stale = true;
    this.revision++;
  }

  private observe() {
    if (this.grid && this.viewport && this.host.isConnected) {
      this.stopObserving ??= observeViewport(this.viewport, this.grid);
    }
  }

  private announceToggle(event: GroupToggledEvent) {
    const before = !event.collapsed;
    if (this.groupToggled.emit(event).defaultPrevented) event.collapsed = before;
  }

  render() {
    this.templated = [];
    const window = this.grid?.getWindow();

    return (
      <Host style={this.height ? { height: this.height } : {}}>
        {window && this.renderGrid(window)}
      </Host>
    );
  }

  private renderGrid(window: GridWindow<Item>) {
    const viewport = toProps(viewportAttributes(window));

    return (
      <div
        {...viewport}
        class={`${viewport.class} ${this.tableClass ?? ''}`}
        aria-label={this.label}
        aria-labelledby={this.labelledBy}
        ref={(element) => (this.viewport = element)}
      >
        <div {...toProps(canvasAttributes(window))}>{window.rows.map((row) => this.renderRow(window, row))}</div>
      </div>
    );
  }

  private renderRow(window: GridWindow<Item>, row: WindowRow) {
    return (
      <div key={row.id} {...toProps(rowAttributes(window, row))}>
        <div
          {...toProps(headerAttributes(window, row))}
          // The click of the sort button bubbles up to here, keyboard included.
          onClick={row.kind === 'field' ? () => this.onHeaderClick(row.dataField) : undefined}
        >
          {this.renderHeader(row)}
        </div>
        {row.kind === 'field' && this.renderCells(window, row)}
      </div>
    );
  }

  private renderHeader(row: WindowRow) {
    if (row.kind === 'group') {
      return (
        <button type="button" aria-expanded={String(!row.collapsed)} onClick={() => this.grid?.toggleGroup(row.group)}>
          {row.collapsed ? '▸' : '▾'} {row.caption}
        </button>
      );
    }
    if (!row.sortable) return row.caption;

    return (
      <button type="button">
        {row.caption}
        <span aria-hidden="true">{row.sort === 'asc' ? ' ▲' : row.sort === 'desc' ? ' ▼' : ''}</span>
      </button>
    );
  }

  private onHeaderClick(dataField: string) {
    const row = this.rows?.find((candidate) => candidate.dataField === dataField) ?? { dataField };
    if (!this.headerClick.emit({ row }).defaultPrevented) this.grid?.toggleSort(dataField);
  }

  private renderCells(window: GridWindow<Item>, row: FieldWindowRow) {
    const source = this.rows?.find((candidate) => candidate.dataField === row.dataField);
    const template = source?.cellTemplate;
    const group = [...(this.fixedGroups ?? []), ...(this.groups ?? [])].find(({ name }) => name === source?.group);

    return window.columns.map((column) => {
      const attributes = toProps(cellAttributes(row, column, this.striped));
      const value = column.item[row.dataField];
      if (!source || !template) {
        // Values are rendered as text nodes: data is never interpreted as markup.
        return (
          <div key={column.key} {...attributes}>
            {String(value ?? '')}
          </div>
        );
      }

      const props = {
        value,
        originalValue: value,
        data: column.item,
        row: source,
        group,
        primaryKey: this.primaryKey ?? '',
      };
      const index = this.templated.push({ template, props }) - 1;
      // Its content belongs to the template: a distinct key keeps the renderer away from it.
      return <div key={`template:${column.key}`} {...attributes} data-template={index} />;
    });
  }
}
