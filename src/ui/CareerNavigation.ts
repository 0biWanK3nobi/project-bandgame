export type CareerTab = 'home' | 'band' | 'music' | 'career' | 'agenda' | 'more';

const TABS: ReadonlyArray<{ id: CareerTab; icon: string; label: string }> = [
  { id: 'home', icon: '⌂', label: 'Início' },
  { id: 'band', icon: '♟', label: 'Banda' },
  { id: 'music', icon: '♫', label: 'Música' },
  { id: 'career', icon: '✦', label: 'Carreira' },
  { id: 'agenda', icon: '▦', label: 'Agenda' },
  { id: 'more', icon: '☰', label: 'Mais' }
];

/**
 * Turns the long career dashboard into focused sections without changing the
 * original gameplay markup or event delegation. Every original node is kept.
 */
export function renderCareerNavigation(markup: string, activeTab: CareerTab): string {
  const parsed = new DOMParser().parseFromString(markup, 'text/html');
  const screen = parsed.querySelector<HTMLElement>('.text-career-screen');
  if (!screen) return markup;

  const header = screen.querySelector<HTMLElement>('.sim-header');
  const nodes = Array.from(screen.children).filter((node) => node !== header);
  const workspace = parsed.createElement('div');
  workspace.className = 'career-workspace';

  const nav = parsed.createElement('nav');
  nav.className = 'career-sidebar';
  nav.setAttribute('aria-label', 'Navegação da carreira');
  nav.setAttribute('role', 'tablist');

  const content = parsed.createElement('div');
  content.className = 'career-content';

  const urgent = parsed.createElement('div');
  urgent.className = 'career-urgent';
  urgent.setAttribute('aria-live', 'polite');

  const panels = new Map<CareerTab, HTMLElement>();
  for (const tab of TABS) {
    const panel = parsed.createElement('section');
    panel.className = 'career-tab-panel';
    panel.dataset.careerPanel = tab.id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-label', tab.label);
    panel.hidden = tab.id !== activeTab;
    panels.set(tab.id, panel);

    const button = parsed.createElement('button');
    button.type = 'button';
    button.className = 'career-nav-item' + (tab.id === activeTab ? ' is-active' : '');
    button.dataset.action = 'career-tab';
    button.dataset.tab = tab.id;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', String(tab.id === activeTab));
    button.setAttribute('aria-controls', 'career-panel-' + tab.id);
    button.id = 'career-tab-' + tab.id;
    button.innerHTML = '<span class="career-nav-icon" aria-hidden="true">' + tab.icon + '</span><span class="career-nav-label">' + tab.label + '</span>';
    if (tab.id === 'career') {
      const hasPending = Boolean(screen.querySelector('.manager-offer-card.is-pending'));
      if (hasPending) {
        const indicator = parsed.createElement('span');
        indicator.className = 'career-nav-indicator';
        indicator.textContent = '!';
        indicator.setAttribute('aria-label', 'Nova proposta');
        button.append(indicator);
      }
    }
    nav.append(button);
    panel.id = 'career-panel-' + tab.id;
  }

  for (const node of nodes) {
    if (!(node instanceof HTMLElement)) continue;
    if (node.matches('.sim-challenge, .sim-event')) {
      urgent.append(node);
      continue;
    }
    const classList = node.classList;
    let destination: CareerTab = 'more';
    if (
      classList.contains('sim-overview') ||
      classList.contains('sim-vitals') ||
      classList.contains('sim-fame-panel') ||
      classList.contains('sim-footer') ||
      node.querySelector('.sim-kicker')?.textContent?.trim() === 'LOCAL ATUAL'
    ) destination = 'home';
    else if (classList.contains('sim-band-grid')) destination = 'band';
    else if (node.querySelector('.sim-songs')) destination = 'music';
    else if (classList.contains('sim-manager') || classList.contains('manager-locked')) destination = 'career';
    else if (classList.contains('sim-journal')) destination = 'agenda';
    else if (classList.contains('sim-health') || node.querySelector('.sim-kicker')?.textContent?.trim() === 'ROLEPLAY') destination = 'more';
    panels.get(destination)?.append(node);
  }

  if (urgent.childElementCount) content.append(urgent);
  for (const tab of TABS) {
    const panel = panels.get(tab.id)!;
    if (!panel.childElementCount) {
      const empty = parsed.createElement('p');
      empty.className = 'career-section-empty';
      empty.textContent = tab.id === 'agenda'
        ? 'Os acontecimentos da sua carreira aparecerão aqui conforme você avançar.'
        : 'Esta seção ainda não tem informações disponíveis.';
      panel.append(empty);
    }
    content.append(panel);
  }

  workspace.append(nav, content);
  if (header) header.after(workspace);
  else screen.prepend(workspace);
  return screen.outerHTML;
}
