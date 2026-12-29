export const CSS_TEXT = `
:where(transposed-grid) { display: block; height: 400px; }
transposed-grid {
  font-family: var(--transposed-table-font-family, 'Roboto', Arial, sans-serif);
  font-size: var(--transposed-table-font-size, 0.875rem);
  color: var(--transposed-table-color, #222);
}
transposed-grid .table_container { height: 100%; background: var(--transposed-table-bg, #fff); }
transposed-grid .cell_header,
transposed-grid .cell_record,
transposed-grid .group_header {
  padding: 0 8px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  align-content: center;
  border-bottom: 1px solid var(--transposed-table-border-color, #c7c7c7);
  border-right: 1px solid var(--transposed-table-border-color, #c7c7c7);
  background: var(--transposed-table-bg, #fff);
}
transposed-grid .cell_header {
  background: var(--transposed-table-header-bg, #f5f5f5);
  border-right-color: var(--transposed-table-header-border-color, #c7c7c7);
  font-family: var(--transposed-table-header-font-family, var(--transposed-table-font-family, 'Roboto', Arial, sans-serif));
  font-size: var(--transposed-table-header-font-size, 1.1em);
  line-height: var(--transposed-table-header-line-height, 1.375rem);
  font-weight: var(--transposed-table-header-font-weight, 500);
  letter-spacing: var(--transposed-table-header-letter-spacing, 0.0071428571em);
  text-decoration: var(--transposed-table-header-text-decoration, inherit);
  text-transform: var(--transposed-table-header-text-transform, inherit);
}
transposed-grid .cell-striped {
  color: var(--transposed-table-striped-color, var(--transposed-table-color, #222));
  background: var(--transposed-table-striped-bg, #f5f5f5);
}
transposed-grid .cell_record:hover {
  color: var(--transposed-table-hover-color, var(--transposed-table-color, #222));
  background: var(--transposed-table-hover-bg, #eee);
}
transposed-grid .group,
transposed-grid .group_header {
  color: var(--transposed-table-group-color, #fff);
  background: var(--transposed-table-group-bg, #455a64);
}
transposed-grid .group_header button {
  all: unset;
  display: block;
  width: 100%;
  cursor: pointer;
  padding: var(--transposed-table-group-header-padding, 0);
  font-family: var(--transposed-table-group-header-font-family, inherit);
  font-size: var(--transposed-table-group-header-font-size, 1.1em);
}
transposed-grid .group_header button:focus-visible { outline: 2px solid currentColor; }
`;

const styled = new WeakSet<Document | ShadowRoot>();

/** Adds the default style once per root. Constructed sheets pass a strict content security policy. */
export function injectStyle(root: Document | ShadowRoot): void {
  if (styled.has(root)) return;
  styled.add(root);

  if ('adoptedStyleSheets' in root && 'replaceSync' in CSSStyleSheet.prototype) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS_TEXT);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    return;
  }
  const style = document.createElement('style');
  style.textContent = CSS_TEXT;
  (root instanceof Document ? root.head : root).append(style);
}
