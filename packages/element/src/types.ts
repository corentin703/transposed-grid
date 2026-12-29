import type { Group, Row as CoreRow } from '@transposed-grid/core';

/** What a cell template receives, as in the previous component. */
export interface CellTemplateProps {
  value: unknown;
  /** The value before edition; same as `value` as long as the grid is read only. */
  originalValue: unknown;
  data: Record<string, unknown>;
  row: Row;
  group: Group | undefined;
  primaryKey: string;
}

/** An element, or an element with its life cycle. `undefined` keeps the default text. */
export type CellTemplateResult =
  | HTMLElement
  | undefined
  | {
      element: HTMLElement;
      /** Called once the element is in its cell, which it receives. */
      constructor?: (cell: HTMLElement) => void;
      /** Called when the cell leaves the screen or is built again. */
      destructor?: () => void;
      /** Called once an editor is in its cell. */
      focus?: () => void;
    };

/** What a checkbox template receives. */
export interface CheckBoxTemplateProps {
  isSelected: boolean;
  /** Only on the "select all" box, when some items are selected. */
  indeterminate: boolean;
  onCheckChange: (isSelected: boolean) => void;
  /** Absent on the "select all" box. */
  data?: Record<string, unknown>;
}

export type CheckBoxTemplate = (props: CheckBoxTemplateProps) => CellTemplateResult;

/** What an edition template receives. */
export interface EditCellTemplateProps extends CellTemplateProps {
  onValueChange: (value: unknown) => void;
}

export interface ToolbarButtonOptions {
  caption: string;
  onClick?: () => void;
}

export interface ToolbarOptions {
  left?: ToolbarButtonOptions[];
  center?: ToolbarButtonOptions[];
  right?: ToolbarButtonOptions[];
}

export type ToolbarTemplate = (props: ToolbarOptions) => CellTemplateResult;

export interface Row extends CoreRow {
  editionCellTemplate?: (props: EditCellTemplateProps) => CellTemplateResult;
  cellTemplate?: (props: CellTemplateProps) => CellTemplateResult;
}
