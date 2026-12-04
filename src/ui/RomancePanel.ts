import type { CareerSave } from '../data/types';
import { getRomanceRoster } from '../gameplay/Simulation';

const escape = (value: string): string => value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);

export function renderRomancePanel(save: CareerSave, currentLocation: string): string {
  const roster = getRomanceRoster(save);
  const partner = roster.find((entry) => entry.isPartner);
  const statusNames: Record<string, string> = { known: 'Conhecido(a)', crush: 'Interesse mútuo', dating: 'Namorando', serious: 'Relacionamento sério', ex: 'Ex-relacionamento' };
  const approachNames: Record<string, string> = { talk: 'prefere conversas sinceras', flirt: 'responde melhor a flertes', date: 'gosta de programas a dois' };
  const action = (characterId: string, id: string, label: string) => '<button data-action="romance-action" data-character="' + characterId + '" data-value="' + id + '">' + label + '</button>';
  const cards = roster.map(({ character, bond, isPartner }) => {
    const placeName = character.location === 'venue' ? 'Porão 84' : 'Discos & Ruído';
    let actions = '';
    if (isPartner) {
      actions = action(character.id, 'talk', 'Conversar') + action(character.id, 'date', 'Marcar encontro') + action(character.id, 'gift', 'Dar presente');
      if (bond && bond.conflicts > 0) actions += action(character.id, 'apologize', 'Pedir desculpas');
      if (bond && bond.status === 'dating' && bond.affection >= 65 && bond.trust >= 60 && bond.chemistry >= 55) actions += action(character.id, 'serious', 'Assumir compromisso sério');
      actions += action(character.id, 'breakup', 'Terminar');
    } else if (partner) {
      actions = '<small class="sim-romance-locked">Você já está em um relacionamento exclusivo.</small>';
    } else if (!bond) {
      actions = currentLocation === character.location
        ? action(character.id, 'meet', 'Puxar conversa')
        : '<small class="sim-romance-locked">Conheça em ' + placeName + '</small>';
    } else if (bond.status === 'ex') {
      actions = '<small class="sim-romance-locked">Relacionamento encerrado</small>';
    } else {
      actions = action(character.id, 'talk', 'Conversar');
      actions += currentLocation === 'venue' || currentLocation === 'record-store' ? action(character.id, 'flirt', 'Flertar') : '<small class="sim-romance-locked">Flertes disponíveis no Porão 84 ou Discos & Ruído</small>';
      if (bond.affection >= 20 && bond.trust >= 15) actions += action(character.id, 'date', 'Convidar para encontro');
      if (bond.affection >= 45 && bond.trust >= 35 && bond.chemistry >= 25) actions += action(character.id, 'commit', 'Pedir em namoro');
    }
    const metrics = bond
      ? '<div class="sim-romance-metrics">' + [['AFETO', bond.affection], ['CONFIANÇA', bond.trust], ['QUÍMICA', bond.chemistry]].map(([label, value]) => '<div><span>' + label + '</span><b>' + value + '%</b><i><em style="width:' + value + '%"></em></i></div>').join('') + '</div>'
      : '<p class="sim-romance-bio">' + escape(character.bio) + '</p>';
    const personality = '<p class="sim-romance-personality">' + escape(approachNames[character.preferredApproach]) + ' · afinidade musical: ' + escape(character.preferredGenres.join(', ')) + '</p>';
    return '<article class="sim-romance-card' + (isPartner ? ' is-partner' : '') + '"><div class="sim-romance-card-head"><div><strong>' + escape(character.name) + '</strong><small>' + character.age + ' anos · ' + escape(character.occupation) + '</small></div><span>' + (bond ? statusNames[bond.status] : escape(character.style)) + '</span></div>' + metrics + personality + '<div class="sim-romance-actions">' + actions + '</div></article>';
  }).join('');
  const intro = partner
    ? '<p class="sim-romance-intro">Você está em um relacionamento com <strong>' + escape(partner.character.name) + '</strong>. Afeto, confiança e química evoluem com o tempo que vocês dedicam um ao outro.</p>'
    : '<p class="sim-romance-intro">Conheça pessoas da cena musical, construa confiança e afinidade e decida quando transformar uma aproximação em namoro. Todos os personagens são adultos.</p>';
  return '<section class="sim-panel sim-romance"><div class="sim-panel-heading"><div><p class="sim-kicker">VIDA PESSOAL</p><h2>Relacionamentos</h2></div><b>' + (partner ? '♥' : '♡') + '</b></div>' + intro + '<div class="sim-romance-grid">' + cards + '</div><small class="sim-hint">Encontros custam R$ 25 e presentes R$ 35. Relacionamentos exigem tempo, diálogo e cuidado; a confiança pode diminuir quando há longos períodos sem contato.</small></section>';
}
