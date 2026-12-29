import { Component, Element, Event, h, Host, Method, Prop, State, type EventEmitter } from '@stencil/core';
import {
  canvasAttributes,
  cellAttributes,
  createTransposedGrid,
  editorAttributes,
  type CellEdit,
  type EditingOptions,
  type EditionCancelEvent,
  type EditionResult,
  type EditionValidationEvent,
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
  type RecordKey,
  type SelectionOptions,
  type SelectionState,
  type SelectionWindowRow,
  type TransposedGrid,
  type WindowColumn,
  type WindowRow,
} from '@transposed-grid/core';
import { fillEditor, handleEditorKey, isControl, observeViewport, readEditor } from '@transposed-grid/core/dom';
import type { CheckBoxTemplate, Row, ToolbarOptions, ToolbarTemplate } from '../../types.js';
import { CellTemplates, type TemplatedCell } from './cell-templates';

type Item = Record<string, unknown>;

interface ItemEvent {
  item: Item;
  /** Position on screen, sorting included. */
  itemIdx: number;
  primaryKey: string;
  primaryKeyValue: RecordKey;
  row?: Row;
}

interface CheckBoxSpec {
  label: string;
  data?: Item;
  isSelected: boolean;
  indeterminate: boolean;
  onCheckChange: (selected: boolean) => void;
  /** What the grid holds now, for this box. */
  current: () => SelectionState['status'];
}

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
  /** What can be edited, and how. */
  @Prop() editing?: EditingOptions;
  /** Buttons above the grid; save and cancel join them when values can be edited. */
  @Prop() toolbar?: ToolbarOptions;
  /** Draws the toolbar instead of the default buttons. */
  @Prop() toolbarTemplate?: ToolbarTemplate;
  /** Adds a row of checkboxes on top. */
  @Prop() selection?: SelectionOptions;
  /** Draws the checkboxes instead of the native ones. */
  @Prop() checkboxTemplate?: CheckBoxTemplate;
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

  /** Cancel it to keep the click from selecting. */
  @Event() itemClick!: EventEmitter<ItemEvent>;
  @Event() itemDoubleClick!: EventEmitter<ItemEvent>;
  /** Cancel it to keep the selection as it was. */
  @Event() itemSelectionChange!: EventEmitter<SelectionState>;

  /** A first change is pending. */
  @Event() editionStarted!: EventEmitter<EditionResult>;
  /** Set `detail.isValid` to false to refuse a value, `detail.message` to say why. */
  @Event() editionValidation!: EventEmitter<EditionValidationEvent>;
  @Event() editionEnded!: EventEmitter<EditionResult>;
  @Event() save!: EventEmitter<EditionResult>;
  /** Cancel it to keep the pending changes. */
  @Event() cancel!: EventEmitter<EditionCancelEvent>;

  @Event() itemHovering!: EventEmitter<ItemEvent>;
  /** Cancel it to keep the menu of the browser closed. */
  @Event() itemContextMenu!: EventEmitter<ItemEvent>;
  @Event() headerContextMenu!: EventEmitter<{ row: Row | undefined }>;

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
  private hovered?: RecordKey;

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

  /** Saves the pending changes. False when the value being typed is refused. */
  @Method()
  saveEdit(): Promise<boolean> {
    return Promise.resolve(this.grid?.saveEdit() ?? false);
  }

  /** Drops the pending changes. */
  @Method()
  cancelEdit(): Promise<void> {
    this.grid?.cancelEdit();
    return Promise.resolve();
  }

  private editingOptions(): EditingOptions | undefined {
    const own = this.editing;
    return (
      own && {
        ...own,
        onValidate: (event) => {
          own.onValidate?.(event);
          this.editionValidation.emit(event);
        },
        onStart: (result) => {
          own.onStart?.(result);
          this.editionStarted.emit(result);
        },
        onEnd: (result) => {
          own.onEnd?.(result);
          this.editionEnded.emit(result);
        },
        onSave: (result) => {
          own.onSave?.(result);
          this.save.emit(result);
        },
        onCancel: (event) => {
          own.onCancel?.(event);
          if (this.cancel.emit(event).defaultPrevented) event.cancelEdit = false;
        },
      }
    );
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
      editing: this.editingOptions(),
      selection: this.selection && {
        ...this.selection,
        onSelectionChange: (event: SelectionState & { canceled?: boolean }) => {
          this.selection?.onSelectionChange?.(event);
          if (this.itemSelectionChange.emit(event).defaultPrevented) event.canceled = true;
        },
      },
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
    const hosts = this.host.querySelectorAll<HTMLElement>('[data-template]');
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
        {window && this.renderToolbar()}
        {window && this.renderGrid(window)}
      </Host>
    );
  }

  private renderToolbar() {
    const { left, center, right = [] } = this.toolbar ?? {};
    const actions: ToolbarOptions['right'] = [...right];
    if (this.editing?.allowUpdating) {
      const { save = 'Save', cancel = 'Cancel' } = this.editing.texts ?? {};
      for (const [caption, run] of [
        [save, () => this.grid?.saveEdit()],
        [cancel, () => this.grid?.cancelEdit()],
      ] as const) {
        const own = actions.findIndex((button) => button.caption === caption);
        const action = { caption, onClick: () => void run() };
        if (own === -1) actions.push(action);
        else actions[own] = action;
      }
    }
    const parts = { left, center, right: actions };
    if (!this.toolbarTemplate && !left?.length && !center?.length && !actions.length) return null;

    if (this.toolbarTemplate) {
      const state = [left, center, actions].map((part) => part?.map((button) => button.caption).join()).join('|');
      const props = { ...parts, data: this.toolbar, state };
      const index = this.templated.push({ template: this.toolbarTemplate, props }) - 1;
      return <div key="custom-toolbar" class="toolbar" data-template={index} />;
    }

    return (
      <div key="toolbar" class="toolbar" role="group" aria-label="Toolbar">
        {[left, center, actions].map((part) => (
          <div class="toolbar__part">
            {part?.map((button) => (
              <button type="button" key={button.caption} onClick={() => button.onClick?.()}>
                {button.caption}
              </button>
            ))}
          </div>
        ))}
      </div>
    );
  }

  private renderGrid(window: GridWindow<Item>) {
    const viewport = toProps(viewportAttributes(window));

    return (
      <div
        key="viewport"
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
          onContextMenu={(event: MouseEvent) => {
            const source = this.rows?.find((candidate) => candidate.dataField === row.dataField);
            if (this.headerContextMenu.emit({ row: source }).defaultPrevented) event.preventDefault();
          }}
        >
          {this.renderHeader(row)}
        </div>
        {row.kind === 'field' && this.renderCells(window, row)}
        {row.kind === 'selection' && this.renderCheckboxes(window, row)}
      </div>
    );
  }

  private renderHeader(row: WindowRow) {
    if (row.kind === 'selection') {
      if (!row.allowSelectAll) return row.caption;
      const all = {
        label: 'Select all',
        isSelected: row.status === 'all',
        indeterminate: row.status === 'some',
        onCheckChange: (selected: boolean) => this.grid?.selectAll(selected),
        current: () => this.grid?.getSelection().status ?? 'none',
      };
      return [this.renderCheckbox(all), ' ', row.caption];
    }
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

  private renderCheckboxes(window: GridWindow<Item>, row: SelectionWindowRow) {
    return window.columns.map((column) => (
      <div key={column.key} {...this.cellProps(row, column)}>
        {this.renderCheckbox({
          label: `Select ${column.key}`,
          data: column.item,
          isSelected: column.selected ?? false,
          indeterminate: false,
          onCheckChange: (selected: boolean) => this.grid?.toggleSelection(column.key, selected),
          current: () => (this.isSelected(column.key) ? 'all' : 'none'),
        })}
      </div>
    ));
  }

  private renderCheckbox({ label, current, ...props }: CheckBoxSpec) {
    if (this.checkboxTemplate) {
      const state = `${props.isSelected}:${props.indeterminate}`;
      const index = this.templated.push({ template: this.checkboxTemplate, props: { ...props, state } }) - 1;
      return <span key={`template:${label}`} data-template={index} />;
    }

    return (
      <input
        key={label}
        type="checkbox"
        aria-label={label}
        checked={props.isSelected}
        ref={(input) => {
          if (input) input.indeterminate = props.indeterminate;
        }}
        onChange={(event) => {
          const input = event.target as HTMLInputElement;
          props.onCheckChange(input.checked);
          // At once, what the grid accepted: a refused change must not stay on screen until a rendering.
          input.checked = current() === 'all';
          input.indeterminate = current() === 'some';
        }}
      />
    );
  }

  private isSelected(key: RecordKey) {
    return this.grid?.getWindow().columns.find((column) => column.key === key)?.selected ?? false;
  }

  private cellProps(row: WindowRow, column: WindowColumn<Item>) {
    return {
      ...toProps(cellAttributes(row, column, this.striped)),
      onClick: (event: MouseEvent) => this.onItemAction(event, row, column, 'click'),
      onDblClick: (event: MouseEvent) => this.onItemAction(event, row, column, 'doubleClick'),
      onMouseEnter: () => {
        if (this.hovered === column.key) return;
        this.hovered = column.key;
        this.itemHovering.emit(this.itemEvent(row, column));
      },
      onContextMenu: (event: MouseEvent) => {
        if (this.itemContextMenu.emit(this.itemEvent(row, column)).defaultPrevented) event.preventDefault();
      },
    };
  }

  private itemEvent(row: WindowRow, column: WindowColumn<Item>): ItemEvent {
    return {
      item: column.item,
      itemIdx: column.index,
      primaryKey: this.primaryKey ?? '',
      primaryKeyValue: column.key,
      row: this.rows?.find((candidate) => candidate.dataField === row.dataField),
    };
  }

  private onItemAction(event: MouseEvent, row: WindowRow, column: WindowColumn<Item>, action: 'click' | 'doubleClick') {
    const inControl = isControl(event.target, event.currentTarget);
    const detail = this.itemEvent(row, column);
    // A checkbox is not the item: it reports through the selection event alone.
    if (row.kind === 'selection' && inControl) return;
    const emitter = action === 'click' ? this.itemClick : this.itemDoubleClick;
    if (!emitter.emit(detail).defaultPrevented && !inControl) this.grid?.activate(column.key, action, row.dataField);
  }

  private renderEditor(
    row: FieldWindowRow,
    column: WindowColumn<Item>,
    edit: CellEdit,
    source: Row | undefined,
    group: Group | undefined,
  ) {
    const error = edit.error && (
      <span key="error" class="cell_error" role="alert">
        {edit.error}
      </span>
    );
    const template = source?.editionCellTemplate;
    if (source && template) {
      const props = {
        value: column.item[row.dataField],
        originalValue: column.original[row.dataField],
        data: column.original,
        row: source,
        group,
        primaryKey: this.primaryKey ?? '',
        onValueChange: (value: unknown) => this.grid?.setEditValue(value),
        state: `edit:${edit.revision}`,
        editor: true,
      };
      const index = this.templated.push({ template, props }) - 1;
      return [<span key={`editor:${edit.dataField}`} data-template={index} />, error];
    }

    return [
      <input
        key={`editor:${edit.dataField}:${edit.revision}`}
        {...toProps(editorAttributes(row, column))}
        type={edit.type}
        ref={(input) => {
          if (input) fillEditor(input, edit);
        }}
        onInput={(event) => this.grid?.setEditValue(readEditor(event.target as HTMLInputElement))}
        onKeyDown={(event) => this.grid && handleEditorKey(event, this.grid)}
      />,
      error,
    ];
  }

  private renderCells(window: GridWindow<Item>, row: FieldWindowRow) {
    const source = this.rows?.find((candidate) => candidate.dataField === row.dataField);
    const template = source?.cellTemplate;
    const group = [...(this.fixedGroups ?? []), ...(this.groups ?? [])].find(({ name }) => name === source?.group);

    return window.columns.map((column) => {
      const attributes = this.cellProps(row, column);
      const value = column.item[row.dataField];
      if (column.editing?.dataField === row.dataField) {
        return (
          <div key={column.key} {...attributes}>
            {this.renderEditor(row, column, column.editing, source, group)}
          </div>
        );
      }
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
        originalValue: column.original[row.dataField],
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
