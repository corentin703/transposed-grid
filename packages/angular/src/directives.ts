import { DestroyRef, Directive, ElementRef, effect, inject, input, type OnInit } from '@angular/core';
import {
  canvasAttributes,
  cellAttributes,
  headerAttributes,
  rowAttributes,
  viewportAttributes,
  type ElementAttributes,
  type WindowColumn,
  type WindowRow,
} from '@transposed-grid/core';
import { applyAttributes, isControl } from '@transposed-grid/core/dom';
import type { GridHandle } from './inject-transposed-grid';

function bindAttributes(attributes: () => ElementAttributes): void {
  const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  effect(() => applyAttributes(element, attributes()));
}

@Directive({ selector: '[tgViewport]' })
export class TgViewport implements OnInit {
  readonly tgViewport = input.required<GridHandle>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    bindAttributes(() => viewportAttributes(this.tgViewport().window()));
  }

  ngOnInit(): void {
    this.destroyRef.onDestroy(this.tgViewport().attach(this.element));
  }
}

@Directive({ selector: '[tgCanvas]' })
export class TgCanvas {
  constructor() {
    const viewport = inject(TgViewport);
    bindAttributes(() => canvasAttributes(viewport.tgViewport().window()));
  }
}

@Directive({ selector: '[tgRow]' })
export class TgRow {
  readonly tgRow = input.required<WindowRow>();
  readonly viewport = inject(TgViewport);

  constructor() {
    bindAttributes(() => rowAttributes(this.viewport.tgViewport().window(), this.tgRow()));
  }
}

@Directive({ selector: '[tgHeader]' })
export class TgHeader {
  constructor() {
    const row = inject(TgRow);
    bindAttributes(() => headerAttributes(row.viewport.tgViewport().window(), row.tgRow()));
  }
}

@Directive({
  selector: '[tgCell]',
  host: { '(click)': 'activate($event, "click")', '(dblclick)': 'activate($event, "doubleClick")' },
})
export class TgCell {
  readonly tgCell = input.required<WindowColumn<unknown>>();
  private readonly row = inject(TgRow);

  constructor() {
    bindAttributes(() => cellAttributes(this.row.tgRow(), this.tgCell(), this.row.viewport.tgViewport().striped()));
  }

  protected activate(event: Event, action: 'click' | 'doubleClick'): void {
    if (isControl(event.target, event.currentTarget)) return;
    this.row.viewport.tgViewport().activate(this.tgCell().key, action);
  }
}

export const TransposedGridDirectives = [TgViewport, TgCanvas, TgRow, TgHeader, TgCell] as const;
