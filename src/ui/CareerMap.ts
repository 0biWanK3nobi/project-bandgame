import type { CareerSave } from '../data/types';
import { CITY_MARKETS, getFameProgress, type CityId } from '../gameplay/FameSystem';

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
  { id: 'studio', name: 'Estúdio Horizonte', district: 'Distrito Criativo', category: 'ESTÚDIO DE GRAVAÇÃO', description: 'Grave demos, produza faixas e lance álbuns. As sessões de gravação acontecem exclusivamente aqui.', access: 'available', group: 'music', x: 48, y: 19, icon: '◉', distance: 'Acesso futuro', route: 'M 180 422 L 280 375 L 410 300 L 480 118' },
  { id: 'record-store', name: 'Discos & Ruído', district: 'Centro Comercial', category: 'LOJA DE DISCOS', description: 'Uma loja independente e ponto de encontro de quem acompanha os lançamentos e a cena musical da cidade.', access: 'available', group: 'culture', x: 83, y: 73, icon: '▤', distance: 'Região sul', route: 'M 180 422 L 280 375 L 410 300 L 560 360 L 720 500 L 830 453' }
];


const CITY_PLACES: Record<Exclude<CityId, 'hometown'>, MapPlace[]> = {
  'porto-vesper': [
    { id:'home', name:'Apartamento alugado', district:'Bairro do Farol', category:'BASE TEMPORÁRIA', description:'Um ponto de apoio simples para organizar a estadia, descansar e preparar a agenda na cidade.', access:'available', group:'home', x:18, y:68, icon:'⌂', distance:'Você está aqui', route:'M 180 422 L 210 390 L 280 375 L 345 330 L 410 300' },
    { id:'music-shop', name:'Cais Sonoro', district:'Rua dos Navegantes', category:'COMÉRCIO MUSICAL', description:'Loja especializada em instrumentos, pedais e equipamentos usados por artistas da cena portuária.', access:'available', group:'services', x:38, y:43, icon:'♫', distance:'A poucos quarteirões', route:'M 180 422 L 210 390 L 280 375 L 345 330 L 380 267' },
    { id:'rehearsal', name:'Armazém 12', district:'Distrito dos Armazéns', category:'SALA DE ENSAIO', description:'Galpão convertido em salas de ensaio, frequentado por bandas independentes e coletivos culturais.', access:'available', group:'music', x:59, y:63, icon:'◈', distance:'Região leste', route:'M 180 422 L 280 375 L 410 300 L 560 360 L 590 391' },
    { id:'venue', name:'Clube Maré Alta', district:'Cais Velho', category:'CASA DE SHOWS', description:'Palco intimista conhecido por noites autorais, showcases e encontros entre bandas em circulação.', access:'available', group:'culture', x:76, y:32, icon:'★', distance:'Distrito noturno', route:'M 180 422 L 280 375 L 410 300 L 560 360 L 690 300 L 760 198' },
    { id:'studio', name:'Estúdio Farol', district:'Distrito Criativo', category:'ESTÚDIO DE GRAVAÇÃO', description:'Estúdio profissional procurado por artistas que querem registrar um som mais definido e competitivo.', access:'available', group:'music', x:48, y:19, icon:'◉', distance:'Região norte', route:'M 180 422 L 280 375 L 410 300 L 480 118' },
    { id:'record-store', name:'Agulha de Prata', district:'Mercado das Docas', category:'LOJA DE DISCOS', description:'Loja de vinis e ponto de encontro de produtores, DJs, colecionadores e jornalistas musicais.', access:'available', group:'culture', x:83, y:73, icon:'▤', distance:'Região sul', route:'M 180 422 L 280 375 L 410 300 L 560 360 L 720 500 L 830 453' }
  ],
  'serra-brava': [
    { id:'home', name:'Pensão dos Artistas', district:'Vila das Oficinas', category:'BASE TEMPORÁRIA', description:'Hospedagem simples usada por músicos em turnê. Um ponto de descanso entre ensaios, compromissos e apresentações.', access:'available', group:'home', x:18, y:68, icon:'⌂', distance:'Você está aqui', route:'M 180 422 L 210 390 L 280 375 L 345 330 L 410 300' },
    { id:'music-shop', name:'Ferro & Som', district:'Avenida das Fábricas', category:'COMÉRCIO MUSICAL', description:'Equipamentos robustos, instrumentos de palco e manutenção para músicos que vivem de estrada.', access:'available', group:'services', x:38, y:43, icon:'♫', distance:'A poucos quarteirões', route:'M 180 422 L 210 390 L 280 375 L 345 330 L 380 267' },
    { id:'rehearsal', name:'Galpão 9', district:'Distrito Industrial', category:'CENTRO DE ENSAIO', description:'Complexo de salas isoladas e estrutura para bandas pesadas prepararem repertórios de palco.', access:'available', group:'music', x:59, y:63, icon:'◈', distance:'Região leste', route:'M 180 422 L 280 375 L 410 300 L 560 360 L 590 391' },
    { id:'venue', name:'Arena Subsolo', district:'Corredor dos Eventos', category:'CASA DE ESPETÁCULOS', description:'Palco de maior capacidade que recebe noites temáticas, showcases e etapas de festivais.', access:'available', group:'culture', x:76, y:32, icon:'★', distance:'Distrito de eventos', route:'M 180 422 L 280 375 L 410 300 L 560 360 L 690 300 L 760 198' },
    { id:'studio', name:'Estúdio Granito', district:'Campus Criativo', category:'ESTÚDIO DE GRAVAÇÃO', description:'Estrutura de gravação e produção procurada por bandas que querem preparar lançamentos de maior alcance.', access:'available', group:'music', x:48, y:19, icon:'◉', distance:'Região norte', route:'M 180 422 L 280 375 L 410 300 L 480 118' },
    { id:'record-store', name:'Discos de Aço', district:'Centro Universitário', category:'LOJA DE DISCOS', description:'Loja independente que também divulga bandas novas e conecta músicos ao circuito universitário.', access:'available', group:'culture', x:83, y:73, icon:'▤', distance:'Região sul', route:'M 180 422 L 280 375 L 410 300 L 560 360 L 720 500 L 830 453' }
  ]
};

const FILTERS: Array<{ id: MapCategory | 'all'; label: string }> = [
  { id: 'all', label: 'TODOS' }, { id: 'music', label: 'MÚSICA' },
  { id: 'culture', label: 'CULTURA' }, { id: 'services', label: 'SERVIÇOS' }
];

const esc = (value: string): string => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

export function renderCareerMap(save: CareerSave, selectedId: string, activeFilter: string): string {
  const currentCityId = (save.gameplay?.currentCity ?? 'hometown') as CityId;
  const currentCity = CITY_MARKETS.find(city => city.id === currentCityId) ?? CITY_MARKETS[0];
  const fame = save.gameplay?.fame ?? 0;
  const fameProgress = getFameProgress(fame);
  const districtNames = currentCityId === 'porto-vesper'
    ? ['BAIRRO DO FAROL', 'DISTRITO DOS ARMAZÉNS', 'CAIS VELHO', 'MERCADO DAS DOCAS']
    : currentCityId === 'serra-brava'
      ? ['VILA DAS OFICINAS', 'DISTRITO INDUSTRIAL', 'CORREDOR DOS EVENTOS', 'CAMPUS CRIATIVO']
      : ['BAIRRO RESIDENCIAL', 'DISTRITO DOS GALPÕES', 'CORREDOR CULTURAL', 'DISTRITO CRIATIVO'];
  const waterLabel = currentCityId === 'porto-vesper' ? 'CANAL DAS DOCAS' : currentCityId === 'serra-brava' ? 'LINHA FÉRREA' : 'RIO DAS ESTAÇÕES';
  const parkLabel = currentCityId === 'porto-vesper' ? 'PRAÇA DOS NAVEGANTES' : currentCityId === 'serra-brava' ? 'PARQUE DAS CHAMINÉS' : 'PRAÇA DAS ARTES';
  const places = currentCityId === 'hometown' ? PLACES : CITY_PLACES[currentCityId];
  const visible = places.filter(place => activeFilter === 'all' || place.group === activeFilter);
  const selected = visible.find(place => place.id === selectedId) ?? visible[0] ?? places[0];
  const markers = visible.map(place => `
    <button type="button" class="city-marker ${place.access === 'locked' ? 'is-locked' : ''} ${place.id === selected.id ? 'is-selected' : ''} ${place.id === 'home' ? 'is-home' : ''}"
      style="--map-x:${place.x}%;--map-y:${place.y}%" data-action="map-place" data-place="${place.id}"
      aria-pressed="${place.id === selected.id}" aria-label="${esc(place.name)}${place.access === 'locked' ? ', bloqueado' : ''}">
      <span class="marker-symbol">${place.icon}</span><span class="marker-label">${esc(place.name)}</span>
    </button>`).join('');
  const citySelector = CITY_MARKETS.map(city => { const unlocked = fame >= city.unlockFame; const current = city.id === currentCityId; const meta = city.id === 'hometown' ? 'CIRCUITO INICIAL' : unlocked ? (current ? 'VOCÊ ESTÁ AQUI' : 'VIAJAR · R$ ' + city.travelCost) : 'REQUER ' + city.unlockFame + ' FAMA'; return '<button class="map-city-choice ' + (current ? 'is-current ' : '') + (unlocked ? '' : 'is-locked') + '" data-action="map-city" data-city="' + city.id + '" ' + (unlocked ? '' : 'disabled') + ' aria-pressed="' + current + '"><strong>' + esc(city.name) + '</strong><small>' + esc(meta) + '</small></button>'; }).join('');
  const filters = FILTERS.map(filter => `<button type="button" class="map-filter ${activeFilter === filter.id ? 'is-active' : ''}" data-action="map-filter" data-filter="${filter.id}" aria-pressed="${activeFilter === filter.id}">${filter.label}</button>`).join('');

  return `
    <div class="career-map-screen">
      <div class="map-heading">
        <div><button type="button" class="back-button" data-action="map-back">← VOLTAR À CARREIRA</button>
          <p class="eyebrow"><span></span> ${esc(currentCity.name.toUpperCase())} · DIA ${String(save.day).padStart(2, '0')}</p>
          <h1>Encontre seu<br><span>próximo passo.</span></h1>
          <p class="map-intro">A cidade está começando a se abrir. Explore os bairros, conheça os espaços musicais e encontre oportunidades para construir sua trajetória.</p>
        </div>
        <div class="map-player-card"><small>ARTISTA</small><strong>${esc(save.character.stageName)}</strong><span>${esc(save.character.genre)} · ${esc(save.character.instrument)}</span><div><b>R$ ${save.cash.toLocaleString('pt-BR')}</b><i>RECURSOS</i></div><div><b>${fame.toLocaleString('pt-BR')}</b><i>FAMA · NÍVEL ${fameProgress.tier.level}</i></div></div>
      </div>
      <div class="map-city-selector" aria-label="Mercados musicais">${citySelector}</div>
      <div class="map-toolbar"><div class="map-filters" role="group" aria-label="Filtrar locais">${filters}</div><span class="map-count"><b>${visible.length.toString().padStart(2, '0')}</b> / 06 LOCAIS</span></div>
      <div class="city-map-layout">
        <section class="city-map" aria-label="Mapa ilustrado e interativo da cidade">
          <div class="map-grid"></div><div class="map-river"></div>
          <svg class="map-art" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
            <defs><pattern id="block-hatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8L8 0" stroke="#c5b99d" stroke-opacity=".08" stroke-width="1"/></pattern></defs>
            <g class="map-parks"><path d="M38 85L195 45L265 145L200 220L70 190Z"/><path d="M690 410L850 390L940 500L820 575L690 520Z"/></g>
            <g class="map-blocks">
              <path d="M55 260L150 225L205 270L165 340L75 355Z"/><path d="M230 75L325 55L365 120L315 180L245 155Z"/>
              <path d="M310 410L390 370L455 420L425 495L330 490Z"/><path d="M480 55L580 35L625 105L570 165L490 145Z"/>
              <path d="M700 75L790 55L845 125L810 190L710 175Z"/><path d="M805 265L910 245L950 320L890 375L800 350Z"/>
              <path d="M530 465L625 435L675 495L635 555L545 545Z"/>
            </g>
            <g class="map-building-marks">
              <rect x="82" y="275" width="54" height="38" rx="3"/><rect x="255" y="95" width="56" height="42" rx="3"/>
              <rect x="345" y="430" width="48" height="35" rx="3"/><rect x="510" y="75" width="56" height="42" rx="3"/>
              <rect x="730" y="95" width="60" height="45" rx="3"/><rect x="830" y="285" width="64" height="44" rx="3"/>
              <rect x="565" y="480" width="56" height="40" rx="3"/>
            </g>
            <g class="map-roads">
              <path d="M40 470L180 430L300 370L410 300L560 360L690 300L850 190L970 220"/>
              <path d="M110 120L230 210L410 300L510 470L720 500L900 450"/>
              <path d="M280 40L340 160L410 300L620 210L820 280L950 380"/>
              <path d="M40 540L230 500L410 470L560 360L700 390L970 520"/>
              <path d="M40 470L180 430L300 370L410 300L560 360L690 300L850 190L970 220" class="road-center"/>
            </g>
            <path class="selected-route" d="${selected.route}"/>
            <g class="map-lamps"><circle cx="302" cy="370" r="4"/><circle cx="410" cy="300" r="4"/><circle cx="560" cy="360" r="4"/><circle cx="690" cy="300" r="4"/></g>
          </svg>
          <div class="map-district district-residential">${districtNames[0]}</div><div class="map-district district-workshops">${districtNames[1]}</div>
          <div class="map-district district-culture">${districtNames[2]}</div><div class="map-district district-creative">${districtNames[3]}</div>
          <div class="map-water-label">${waterLabel}</div>
          <div class="map-park-label">${parkLabel}</div>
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
          <div class="map-place-action">${selected.access === 'locked' ? 'ACESSO BLOQUEADO · PROGRIDA NA CARREIRA PARA DESCOBRIR ESTE LOCAL' : '<button type="button" class="button button-primary" data-action="visit-place" data-place="' + selected.id + '">IR PARA ESTE LOCAL ↗</button>'}</div>
          <div class="map-legend"><span><i class="legend-dot"></i> Mapeado</span><span><i class="legend-dot locked"></i> Bloqueado</span><span><i class="legend-line"></i> Rota</span></div>
        </aside>
      </div>
      <div class="map-bottomline"><span><b>${currentCity.identity}</b> / ${esc(currentCity.name.toUpperCase())}</span><span>Selecione um local para viajar e acessar suas atividades específicas.</span></div>
    </div>`;
}
