import type { CareerSave } from '../data/types';

type MapPlace = {
  id: string; name: string; district: string; category: string;
  description: string; status: 'available' | 'locked'; x: number; y: number;
  icon: string; distance: string;
};

const PLACES: MapPlace[] = [
  { id: 'home', name: 'Seu apartamento', district: 'Bairro Residencial', category: 'PONTO DE PARTIDA', description: 'Seu primeiro espaço. Aqui você organiza a rotina, acompanha sua situação financeira e decide os próximos passos da carreira.', status: 'available', x: 18, y: 68, icon: '⌂', distance: 'Você está aqui' },
  { id: 'music-shop', name: 'Loja de instrumentos', district: 'Rua das Oficinas', category: 'COMÉRCIO MUSICAL', description: 'Instrumentos, cordas, baquetas e pequenos equipamentos. Um lugar para preparar seu equipamento antes de procurar oportunidades.', status: 'available', x: 38, y: 43, icon: '♫', distance: 'A poucos quarteirões' },
  { id: 'rehearsal', name: 'Garagem 27', district: 'Distrito dos Galpões', category: 'SALA DE ENSAIO', description: 'Uma sala independente para praticar, conhecer músicos e começar a transformar ideias em repertório.', status: 'available', x: 59, y: 63, icon: '◈', distance: 'Região leste' },
  { id: 'venue', name: 'Porão 84', district: 'Corredor Cultural', category: 'PALCO INDEPENDENTE', description: 'Um pequeno espaço de música ao vivo. Oportunidades de apresentação poderão surgir conforme sua carreira avançar.', status: 'available', x: 76, y: 32, icon: '★', distance: 'Centro cultural' },
  { id: 'studio', name: 'Estúdio Horizonte', district: 'Distrito Criativo', category: 'ESTÚDIO DE GRAVAÇÃO', description: 'Estrutura profissional para registrar suas músicas. O acesso será integrado à progressão da carreira.', status: 'locked', x: 48, y: 19, icon: '◉', distance: 'Acesso futuro' },
  { id: 'record-store', name: 'Discos & Ruído', district: 'Centro Comercial', category: 'LOJA DE DISCOS', description: 'Uma loja de discos e ponto de encontro de quem acompanha a cena local.', status: 'available', x: 83, y: 73, icon: '▤', distance: 'Região sul' }
];

const esc = (value: string): string => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

export function renderCareerMap(save: CareerSave, selectedId: string): string {
  const selected = PLACES.find(place => place.id === selectedId) ?? PLACES[0];
  const markers = PLACES.map(place => `
    <button class="city-marker ${place.status === 'locked' ? 'is-locked' : ''} ${place.id === selected.id ? 'is-selected' : ''} ${place.id === 'home' ? 'is-home' : ''}"
      style="--map-x:${place.x}%;--map-y:${place.y}%" data-action="map-place" data-place="${place.id}"
      aria-pressed="${place.id === selected.id}" aria-label="${esc(place.name)}${place.status === 'locked' ? ', bloqueado' : ''}">
      <span class="marker-symbol">${place.status === 'locked' ? '⌑' : place.icon}</span><span class="marker-label">${esc(place.name)}</span>
    </button>`).join('');
  return `
    <div class="career-map-screen">
      <div class="map-heading">
        <div><button class="back-button" data-action="map-back">← VOLTAR À CARREIRA</button>
          <p class="eyebrow"><span></span> MAPA DA CIDADE · DIA ${String(save.day).padStart(2, '0')}</p>
          <h1>Encontre seu<br><span>próximo passo.</span></h1>
          <p class="map-intro">Uma cidade para descobrir. Locais, contatos e oportunidades serão incorporados à sua trajetória musical.</p>
        </div>
        <div class="map-player-card"><small>ARTISTA</small><strong>${esc(save.character.stageName)}</strong><span>${esc(save.character.genre)} · ${esc(save.character.instrument)}</span><div><b>R$ ${save.cash.toLocaleString('pt-BR')}</b><i>RECURSOS</i></div></div>
      </div>
      <div class="city-map-layout">
        <section class="city-map" aria-label="Mapa ilustrado da cidade">
          <div class="map-grid"></div><div class="map-river"></div>
          <div class="map-district district-residential">BAIRRO RESIDENCIAL</div>
          <div class="map-district district-workshops">DISTRITO DOS GALPÕES</div>
          <div class="map-district district-culture">CORREDOR CULTURAL</div>
          <div class="map-district district-creative">DISTRITO CRIATIVO</div>
          <svg class="map-roads" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
            <path d="M40 470 L180 430 L300 370 L410 300 L560 360 L690 300 L850 190 L970 220" />
            <path d="M110 120 L230 210 L410 300 L510 470 L720 500 L900 450" />
            <path d="M280 40 L340 160 L410 300 L620 210 L820 280 L950 380" />
            <path d="M40 540 L230 500 L410 470 L560 360 L700 390 L970 520" />
            <path class="road-center" d="M40 470 L180 430 L300 370 L410 300 L560 360 L690 300 L850 190 L970 220" />
          </svg>
          <div class="map-water-label">RIO DAS ESTAÇÕES</div>
          ${markers}
          <div class="map-compass"><span>N</span><b>✦</b></div>
          <div class="map-scale"><span></span> MAPA ESQUEMÁTICO · CENTRO URBANO</div>
        </section>
        <aside class="map-location-panel">
          <div class="map-panel-top"><span>LOCAL SELECIONADO</span><b>${selected.status === 'locked' ? 'BLOQUEADO' : 'DISPONÍVEL'}</b></div>
          <div class="map-place-icon">${selected.icon}</div>
          <p class="eyebrow">${selected.category}</p><h2>${esc(selected.name)}</h2>
          <p class="map-district-name">${selected.district}</p>
          <p class="map-place-description">${selected.description}</p>
          <div class="map-place-distance"><span>⌖</span> ${selected.distance}</div>
          <div class="map-place-action">${selected.status === 'locked' ? 'ESTE LOCAL SERÁ DESBLOQUEADO MAIS ADIANTE' : 'LOCALIZAÇÃO DISPONÍVEL PARA VISITA FUTURA'}</div>
          <div class="map-legend"><span><i class="legend-dot"></i> Disponível</span><span><i class="legend-dot locked"></i> Bloqueado</span></div>
        </aside>
      </div>
      <div class="map-bottomline"><span><b>06</b> LOCAIS MAPEADOS</span><span>O mapa será conectado às atividades e ao calendário da carreira nas próximas etapas.</span></div>
    </div>`;
}
