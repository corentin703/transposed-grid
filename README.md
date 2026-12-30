# transposed-grid

A **headless**, virtualized transposed grid: one record per column, one field per row. Made to compare technical data.

**[Documentation and live demos](https://corentin703.github.io/transposed-grid/)**

Sorting, selection, cell editing with validation, collapsible and pinned groups, free cell rendering, comparison
against a reference, keyboard support, toolbar and column resizing.

| Package | Content |
|---|---|
| [`transposed-grid-core`](packages/core/README.md) | model and state, no framework |
| [`transposed-grid`](packages/element/README.md) | `<transposed-grid>` web component |
| [`transposed-grid-react`](packages/react/README.md) | `useTransposedGrid` hook |
| [`transposed-grid-angular`](packages/angular/README.md) | `injectTransposedGrid` and directives |

Version 2.0 is not on npm yet.

## Try it

With [devenv](https://devenv.sh):

```sh
make setup   # install and build
make dev     # JavaScript: 5301, React: 5302, Angular: 5303 (tabs at the top of the page)
make stop
make site    # the documentation site, locally
make check   # the same checks as CI
```

## Layout

```
packages/   the library
examples/   one application per integration, on the same made-up data
site/       the documentation site
e2e/        browser scenarios, shared by the three examples
docs/       design and migration guide
plans/      milestones
```

Requirements: [`BIBLE.md`](BIBLE.md). Progress: [`STATUS.md`](STATUS.md).

## Licence

[MIT](LICENSE)
