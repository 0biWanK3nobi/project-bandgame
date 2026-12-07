import type { BandManagerOffer, CareerSave } from '../data/types';

const safe = (value: string): string => value.replace(/[&<>"']/g, (character) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[character] ?? character);
const money = (value: number): string => 'R$ ' + value.toLocaleString('pt-BR');

function offerCard(offer: BandManagerOffer, day: number, nextTourEligibleDay = 0): string {
  const isPending = offer.status === 'pending';
  const isTour = offer.type === 'tour';
  const reward = offer.cashReward > 0 ? money(offer.cashReward) + (isTour ? ' ao aceitar' : '') : 'Cachê ao concluir';
  const fame = offer.fameReward > 0 ? ' · +' + offer.fameReward.toLocaleString('pt-BR') + ' fama' : '';
  const fans = offer.fansReward && offer.fansReward > 0 ? ' · +' + offer.fansReward.toLocaleString('pt-BR') + ' fãs' : '';
  const reputation = offer.reputationReward && offer.reputationReward > 0 ? ' · +' + offer.reputationReward + ' reputação' : '';
  const terms = safe(offer.terms);
  const timing = isPending ? 'Expira no dia ' + offer.expiresDay : 'Contrato até o dia ' + offer.expiresDay;
  const tourLocked = isTour && day < nextTourEligibleDay;
  const controls = isPending
    ? '<div class="manager-offer-actions"><button type="button" data-action="manager-offer" data-offer="' + safe(offer.id) + '" data-choice="accept"' + (tourLocked ? ' disabled aria-disabled="true"' : '') + '>Aceitar proposta</button><button type="button" data-action="manager-offer" data-offer="' + safe(offer.id) + '" data-choice="decline">Recusar</button></div>' + (tourLocked ? '<small class="sim-hint">A banda precisa se recuperar da última turnê. Nova campanha disponível a partir do dia ' + nextTourEligibleDay + '.</small>' : '')
    : '<span class="manager-contract-status">EM ANDAMENTO · ' + Math.max(0, offer.expiresDay - day) + ' DIAS RESTANTES</span>';
  return '<article class="manager-offer-card ' + (isPending ? 'is-pending' : 'is-active') + '"><div class="manager-offer-heading"><div><small>' + safe(offer.source) + '</small><strong>' + safe(offer.title) + '</strong></div><span>' + (isPending ? 'PROPOSTA' : 'CONTRATO') + '</span></div><p>' + safe(offer.description) + '</p><p class="manager-offer-terms">' + terms + '</p><div class="manager-offer-meta"><b>' + reward + fame + fans + reputation + '</b><small>' + timing + '</small></div>' + controls + '</article>';
}

export function renderManagerPanel(save: CareerSave): string {
  const state = save.gameplay;
  const fame = state?.fame ?? 0;
  const manager = state?.manager;
  if (!manager) {
    const releasedAlbums = (state?.albums ?? []).filter((album) => album.released).length;
    return '<section class="sim-panel manager-locked"><div class="sim-panel-heading"><div><p class="sim-kicker">GESTÃO PROFISSIONAL</p><h2>Empresário da banda</h2></div><b>BLOQUEADO</b></div><p>O empresário será desbloqueado automaticamente quando o primeiro álbum da banda for lançado. A partir daí, ele cuidará da agenda, dos contratos, da manutenção administrativa e das oportunidades profissionais.</p><small>' + releasedAlbums + ' / 1 ÁLBUM LANÇADO</small></section>';
  }
  const hasReleasedAlbum = (state?.albums ?? []).some((album) => album.released);
  const visibleOffers = manager.offers.filter((offer) =>
    hasReleasedAlbum || offer.type !== 'tour' || !['pending', 'active'].includes(offer.status)
  );
  const pending = visibleOffers.filter((offer) => offer.status === 'pending');
  const active = visibleOffers.filter((offer) => offer.status === 'active');
  const history = manager.offers.filter((offer) => ['completed', 'declined', 'expired'].includes(offer.status)).reverse();
  const historyMarkup = history.length ? history.map((offer) => '<article class="manager-history-item"><div><strong>' + safe(offer.title) + '</strong><small>' + safe(offer.source) + '</small></div><span class="is-' + offer.status + '">' + ({ completed: 'CONCLUÍDO', declined: 'RECUSADO', expired: 'EXPIRADO', pending: 'PENDENTE', active: 'ATIVO' }[offer.status]) + '</span></article>').join('') : '<p class="manager-empty">Os acordos concluídos, recusados ou expirados aparecerão aqui.</p>';
  const pendingMarkup = pending.length ? pending.map((offer) => offerCard(offer, save.day, manager.nextTourEligibleDay ?? 0)).join('') : '<p class="manager-empty">Nenhuma proposta aguardando resposta. Caio continuará prospectando oportunidades.</p>';
  const activeMarkup = active.length ? active.map((offer) => offerCard(offer, save.day, manager.nextTourEligibleDay ?? 0)).join('') : '<p class="manager-empty">Nenhum contrato ativo no momento.</p>';
  const tourRecovery = (manager.nextTourEligibleDay ?? 0) > save.day ? '<p class="sim-hint">Próxima turnê disponível a partir do dia ' + manager.nextTourEligibleDay + '. O intervalo de recuperação impede campanhas consecutivas.</p>' : '';
  return '<section class="sim-panel sim-manager"><div class="sim-panel-heading"><div><p class="sim-kicker">REPRESENTAÇÃO OFICIAL · DESDE O DIA ' + manager.hiredDay + '</p><h2>' + safe(manager.name) + '</h2><small>' + safe(manager.agency) + '</small></div><span class="manager-trust">CONFIANÇA ' + manager.trust + '%</span></div><p class="manager-intro">Seu empresário cuida dos bastidores: agenda, negociações, prazos, pagamentos recorrentes e relacionamento com produtores, imprensa e gravadoras.</p><div class="manager-stats"><div><small>PROPOSTAS PENDENTES</small><b>' + pending.length + '</b></div><div><small>CONTRATOS ATIVOS</small><b>' + active.length + '</b></div><div><small>NEGÓCIOS FECHADOS</small><b>' + manager.completedDeals + '</b></div></div><div class="manager-maintenance"><small>RELATÓRIO DE MANUTENÇÃO · DIA ' + manager.lastMaintenanceDay + '</small><p>' + safe(manager.maintenanceReport) + '</p><span>Agenda · Contratos · Pagamentos · Imagem pública</span></div><div class="manager-section-heading"><div><p class="sim-kicker">CAIXA DE ENTRADA</p><h3>Propostas recebidas</h3></div><b>' + pending.length + '</b></div><div class="manager-offer-list">' + pendingMarkup + '</div><div class="manager-section-heading"><div><p class="sim-kicker">GESTÃO DE ACORDOS</p><h3>Contratos em andamento</h3></div><b>' + active.length + '</b></div><div class="manager-offer-list">' + activeMarkup + '</div><div class="manager-section-heading"><div><p class="sim-kicker">REGISTRO PROFISSIONAL</p><h3>Histórico recente</h3></div><b>' + history.length + '</b></div><div class="manager-history-list">' + historyMarkup + '</div><small class="sim-hint">Propostas têm prazo de resposta. Leia as condições: contratos podem envolver comissões, duração e obrigações.</small></section>';
}
