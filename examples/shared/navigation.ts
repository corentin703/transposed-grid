import { comparisonControls } from './comparison';
import { currentDemo, demos } from './demos';

const FRAMEWORKS = [
  { label: 'JavaScript', folder: 'vanilla' },
  { label: 'React', folder: 'react' },
  { label: 'Angular', folder: 'angular' },
];

/** On a workstation each example has its own port; once published they are sibling folders. */
function address(index: number, folder: string, demo: string) {
  const port = Number(location.port);
  const local = [4301, 4302, 4303, 5301, 5302, 5303].includes(port);
  const base = local
    ? `${location.protocol}//${location.hostname}:${port - (port % 10) + 1 + index}/`
    : new URL(`../${folder}/`, location.href).href;
  return `${base}?demo=${demo}`;
}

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
  const own = document.documentElement.dataset['framework'];
  // Inside the documentation site, its own menus replace these.
  const embedded = new URLSearchParams(location.search).has('embed');

  const header = document.createElement('header');
  header.append(
    bar('Demos', demos.map(({ id, title }) => link(title, `?demo=${id}`, id === demo.id))),
    bar(
      'Frameworks',
      FRAMEWORKS.map(({ label, folder }, index) => link(label, address(index, folder, demo.id), folder === own)),
    ),
  );
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.className = 'announcement';
  if (!embedded) document.body.prepend(header);
  else {
    document.documentElement.classList.add('embedded');
    // The host page already has its main content: this is one region of it.
    const main = document.querySelector('main');
    if (main) {
      const region = document.createElement('section');
      region.setAttribute('aria-label', document.title);
      region.append(...main.childNodes);
      main.replaceWith(region);
    }
  }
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
