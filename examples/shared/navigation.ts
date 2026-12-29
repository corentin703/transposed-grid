import { comparisonControls } from './comparison';
import { currentDemo, demos } from './demos';

// The three examples are served on ports ending in 1, 2 and 3.
const FRAMEWORKS = ['JavaScript', 'React', 'Angular'];

function link(label: string, href: string, current: boolean) {
  const anchor = document.createElement('a');
  anchor.textContent = label;
  anchor.href = href;
  if (current) anchor.setAttribute('aria-current', 'page');
  return anchor;
}

function bar(label: string, links: HTMLAnchorElement[]) {
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', label);
  nav.append(...links);
  return nav;
}

/** Puts the tab bar at the top of the page. */
export function mountNavigation() {
  const demo = currentDemo();
  const port = Number(location.port);
  const own = (port % 10) - 1;

  const header = document.createElement('header');
  header.append(
    bar('Demos', demos.map(({ id, title }) => link(title, `?demo=${id}`, id === demo.id))),
    bar(
      'Frameworks',
      FRAMEWORKS.map((name, index) =>
        link(name, `${location.protocol}//${location.hostname}:${port - own + index}/?demo=${demo.id}`, index === own),
      ),
    ),
  );
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.className = 'announcement';
  document.body.prepend(header);
  const title = document.querySelector('h1');
  title?.after(status);
  if (demo.compares) {
    title?.after(comparisonControls(demo.makeItems().map((item) => ({ value: item.ref, text: item.name }))));
  }
}

/** Shows what a cell just did. */
export function announce(message: string) {
  const status = document.querySelector('.announcement');
  if (status) status.textContent = message;
}
