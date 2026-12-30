# Requirements — transposed-grid

## 1. Vision

A showcase of skills: start from a concrete need (comparing technical data in an MES) and turn it into a component
that is really usable.

It is a showcase **and** a library usable in production in real projects.

## 2. Approved decisions

- **Vertical** grid: one record per column, one field per row (in the spirit of the DevExpress WebForms VerticalGrid).
- **Headless**, front-end only.
- **Own core** in TypeScript, designed for the vertical layout (no TanStack Table).
- **React** and **Angular** adapters, plus an example of use in **JavaScript without a framework**.
- A **demo site** pleasant to read and to use.
- **Everything is tested.**
- The framework-free JavaScript API stays **roughly backward compatible** with the existing one; every breaking change
  is described in a **migration guide**.
- **Parity**: a feature is done only when it works in the three examples (React, Angular, JS), checked by the same
  browser scenario.

## 3. Reference features (from the previous component, commit `97d8c06`)

Record sorting, collapsible or fixed field groups, selection, cell editing with validation, custom rendering of cells
and checkboxes, toolbar, column resizing, fixed headers.

## 4. Proposed, to be approved

- Backward compatibility: a `<transposed-grid>` element rebuilt on the core, with the same properties, events and
  methods. The reference is the old code, at commit `97d8c06` (decided on 2026-12-29).
- Astro Starlight site; each example is a small standalone application, shown in the page next to its code. The three
  frameworks are treated equally.
- Online demo: data sheet comparison, highlighted differences, "only differences" filter.
- Stencil web component and old wrapper: removed (2026-12-29).

## 5. Out of scope for now

Back end, adapters other than React and Angular.
