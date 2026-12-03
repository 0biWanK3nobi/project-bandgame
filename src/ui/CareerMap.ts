import type { CareerSave } from '../data/types';

type MapCategory = 'home' | 'music' | 'services' | 'culture';
type MapPlace = {
  id: string; name: string; district: string; category: string; description: string;
  access: 'available' | 'locked'; group: MapCategory; x: number; y: number;
  icon: string; distance: string; route: string;
};

const PLACES: MapPlace[] = [
  { id: 'home', name: 'Seu apartamento', district: 'Bairro Residencial', category: 'PONTO DE PARTIDA', description: 'Seu espaço de descanso e planejamento. Organize a rotina, acompanhe os recursos e prepare os próximos passos da carreira.', access: 'available', group: 'home', x: 18, y: 68, icon: '⌂', distance: 'Você está aqui', route: 'M 180 422 L 210 390 L 280 375 L 345 330 L 410 300' },
  { id: 'music-shop', name: 'Loja de instrumentos', district: 'Rua das Oficinas', category: 'COMÉRCIO MUSICAL', description: 'Instrumentos, cordas, baquetas e equipamentos. Um ponto para preparar seu som e conhecer fornecedores da cena local.', access: 'available', group: 'services', x: 38, y: 43, icon: '♫', distance: 'A poucos quarteirões', route: 'M 180 422 L 210 390 L 280 375 L 345 330 L 380 267' },
  { id: 'rehearsal', name: 'Garagem 27', district: 'Distrito dos Galpões', category: 'SALA DE ENSAIO', description: 'Uma sala independente para praticar, montar repertório e conhecer músicos. Um dos primeiros espaços importantes para quem está começando.', access: 'available', group: 'music', x: 59, y: 63, icon: '◈', distance: 'Região leste', route: 'M 180 422 L 280 375 L 410 300 L 560 360 L 590 391' },
  { id: 'venue', name: 'Porão 84', district: 'Corredor Cultural', category: 'PALCO INDEPENDENTE', description: 'Um espaço pequeno de música ao vivo. Shows, contatos e oportunidades poderão aparecer conforme a carreira evoluir.', access: 'available', group: 'culture', x: 76, y: 32, icon: '★', distance: 'Centro cultural', route: 'M 180 422 L 280 375 L 410 300 L 560 360 L 690 300 L 760 198' },
  { id: 'studio', name: 'Estúdio Horizonte', district: 'Distrito Criativo', category: 'ESTÚDIO DE GRAVAÇÃO', description: 'Estrutura de gravação para transformar ideias em demos e lançamentos. O acesso será liberado por progressão de carreira.', access: 'locked', group: 'music', x: 48, y: 19, icon: '◉', distance: 'Acesso futuro', route: 'M 180 422 L 280 375 L 410 300 L 480 118' },
  { id: 'record-store', name: 'Discos & Ruído', district: 'Centro Comercial', category: 'LOJA DE DISCOS', description: 'Uma loja independente e ponto de encontro de quem acompanha os lançamentos e a cena musical da cidade.', access: 'available', group: 'culture', x: 83, y: 73, icon: '▤', distance: 'Região sul', route: 'M 180 422 L 280 375 L 410 300 L 560 360 L 720 500 L 830 453' }
];

const FILTERS: Array<{ id: MapCategory | 'all'; label: string }> = [
  { id: 'all', label: 'TODOS' }, { id: 'music', label: 'MÚSICA' },
  { id: 'culture', label: 'CULTURA' }, { id: 'services', label: 'SERVIÇOS' }
];

const esc = (value: string): string => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

export function renderCareerMap(save: CareerSave, selectedId: string, activeFilter: string): string {
  const visible = PLACES.filter(place => activeFilter === 'all' || place.group === activeFilter);
  const selected = visible.find(place => place.id === selectedId) ?? visible[0] ?? PLACES[0];
  const markers = visible.map(place => `
    <button class="city-marker ${place.access === 'locked' ? 'is-locked' : ''} ${place.id === selected.id ? 'is-selected' : ''} ${place.id === 'home' ? 'is-home' : ''}"
      style="--map-x:${place.x}%;--map-y:${place.y}%" data-action="map-place" data-place="${place.id}"
      aria-pressed="${place.id === selected.id}" aria-label="${esc(place.name)}${place.access === 'locked' ? ', bloqueado' : ''}">
      <span class="marker-symbol">${place.icon}</span><span class="marker-label">${esc(place.name)}</span>
    </button>`).join('');
  const filters = FILTERS.map(filter => `<button class="map-filter ${activeFilter === filter.id ? 'is-active' : ''}" data-action="map-filter" data-filter="${filter.id}" aria-pressed="${activeFilter === filter.id}">${filter.label}</button>`).join('');

  return `
    <div class="career-map-screen">
      <div class="map-heading">
        <div><button class="back-button" data-action="map-back">← VOLTAR À CARREIRA</button>
          <p class="eyebrow"><span></span> MAPA DA CIDADE · DIA ${String(save.day).padStart(2, '0')}</p>
          <h1>Encontre seu<br><span>próximo passo.</span></h1>
          <p class="map-intro">A cidade está começando a se abrir. Explore os bairros, conheça os espaços musicais e encontre oportunidades para construir sua trajetória.</p>
        </div>
        <div class="map-player-card"><small>ARTISTA</small><strong>${esc(save.character.stageName)}</strong><span>${esc(save.character.genre)} · ${esc(save.character.instrument)}</span><div><b>R$ ${save.cash.toLocaleString('pt-BR')}</b><i>RECURSOS</i></div></div>
      </div>
      <div class="map-toolbar"><div class="map-filters" role="group" aria-label="Filtrar locais">${filters}</div><span class="map-count"><b>${visible.length.toString().padStart(2, '0')}</b> / 06 LOCAIS</span></div>
      <div class="city-map-layout">
        <section class="city-map" aria-label="Mapa ilustrado e interativo da cidade">
          <div id="career-map-phaser" class="career-map-phaser" role="img" aria-label="Mapa da cidade renderizado pelo Phaser 4. Use as setas ou WASD para mover o marcador e a roda do mouse para aproximar."></div>
          <div class="map-district district-residential">BAIRRO RESIDENCIAL</div><div class="map-district district-workshops">DISTRITO DOS GALPÕES</div>
          <div class="map-district district-culture">CORREDOR CULTURAL</div><div class="map-district district-creative">DISTRITO CRIATIVO</div>
          <div class="map-water-label">RIO DAS ESTAÇÕES</div>
          <div class="map-park-label">PRAÇA DAS ARTES</div>
          ${markers}
          <div class="map-compass"><span>N</span><b>✦</b></div><div class="map-scale"><span></span> MAPA ESQUEMÁTICO · CENTRO URBANO</div>
          <div class="map-mapstamp">BG / CITY GRID <i>01</i></div>
        </section>
        <aside class="map-location-panel">
          <div class="map-panel-top"><span>LOCAL SELECIONADO</span><b class="${selected.access === 'locked' ? 'status-locked' : ''}">${selected.access === 'locked' ? 'BLOQUEADO' : 'DESCOBERTA'}</b></div>
          <div class="map-place-icon">${selected.icon}</div><p class="eyebrow">${selected.category}</p>
          <h2>${esc(selected.name)}</h2><p class="map-district-name">${selected.district}</p>
          <p class="map-place-description">${selected.description}</p>
          <div class="map-place-distance"><span>⌖</span>${selected.distance}</div>
          <div class="map-place-action">${selected.access === 'locked' ? 'ACESSO BLOQUEADO · PROGRIDA NA CARREIRA PARA DESCOBRIR ESTE LOCAL' : 'PONTO DE INTERESSE MAPEADO · INTERAÇÕES SERÃO LIBERADAS NA PROGRESSÃO'}</div>
          <div class="map-legend"><span><i class="legend-dot"></i> Mapeado</span><span><i class="legend-dot locked"></i> Bloqueado</span><span><i class="legend-line"></i> Rota</span></div>
        </aside>
      </div>
      <div class="map-bottomline"><span><b>01</b> / PRIMEIROS PASSOS NA CIDADE</span><span>Locais selecionáveis · atividades e deslocamento serão integrados à carreira.</span></div>
    </div>`;
}
