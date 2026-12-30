// Server rendering: every package must import where there is no DOM.
import '@angular/compiler';

for (const name of ['transposed-grid-core', 'transposed-grid-core/dom', 'transposed-grid', 'transposed-grid-react', 'transposed-grid-angular']) {
  await import(name);
}
console.log('Import without DOM: ok');
