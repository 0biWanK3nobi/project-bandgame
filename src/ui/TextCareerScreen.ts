import type { CareerSave } from '../data/types';
import { getRecruitableMembers, getSimulation } from '../gameplay/Simulation';
import { renderPortrait } from './Portrait';
import { PORTRAITS } from '../data/types';
import { renderRomancePanel } from './RomancePanel';
import { getFameProgress, CITY_MARKETS } from '../gameplay/FameSystem';
import { renderManagerPanel } from './ManagerPanel';

const safe = (value: string): string => value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
const clock = (minutes: number): string => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export function renderTextCareer(save: CareerSave): string {
  const state = getSimulation(save);
  const portrait = PORTRAITS.find((item) => item.id === save.character.portrait) ?? PORTRAITS[0];
  const challenge = state.challenge;
  const location = state.currentLocation ?? 'apartment';
  const cityId = state.currentCity ?? 'hometown';
  const city = CITY_MARKETS.find((item) => item.id === cityId) ?? CITY_MARKETS[0];
  const locationNames: Record<string,string> = cityId === 'porto-vesper'
    ? { apartment:'Apartamento alugado · Porto Vesper', rehearsal:'Armazém 12', studio:'Estúdio Farol', venue:'Clube Maré Alta', 'music-shop':'Cais Sonoro', 'record-store':'Agulha de Prata' }
    : cityId === 'serra-brava'
      ? { apartment:'Pensão dos Artistas · Serra Brava', rehearsal:'Galpão 9', studio:'Estúdio Granito', venue:'Arena Subsolo', 'music-shop':'Ferro & Som', 'record-store':'Discos de Aço' }
      : { apartment:'Apartamento da banda', rehearsal:'Garagem 27', studio:'Estúdio Horizonte', venue:'Porão 84', 'music-shop':'Loja de instrumentos', 'record-store':'Discos & Ruído' };
  const fameProgress = getFameProgress(state.fame ?? 0);
  const famePanel = '<section class="sim-panel sim-fame-panel"><div class="sim-panel-heading"><div><p class="sim-kicker">RECONHECIMENTO DA BANDA</p><h2>Nível ' + fameProgress.tier.level + ' · ' + fameProgress.tier.title + '</h2></div><b>' + (state.fame ?? 0).toLocaleString('pt-BR') + ' FAMA</b></div><div class="sim-fame-track"><i style="width:' + fameProgress.progress + '%"></i></div><div class="sim-fame-foot"><span>' + (fameProgress.next ? (fameProgress.remaining + ' pontos para ' + fameProgress.next.title) : 'Nível máximo alcançado') + '</span><span>' + city.name + '</span></div></section>';
  const health = state.health ?? { physical:100, mental:100, dependency:0, intoxication:0, coordination:100, lastUseDay:0 };
  const actionButton = (id:string,label:string,desc:string) => '<button data-action="sim-activity" data-value="'+id+'"><span class="sim-activity-icon">♫</span><strong>'+label+'</strong><small>'+desc+'</small></button>';
  const locationActions = location === 'apartment' ? actionButton('rehearse','Ensaiar','Pratique com a banda')+actionButton('compose','Compor','Desenvolva ideias')+actionButton('rest','Descansar','Recupere energia')+actionButton('socialize','Socializar','Converse com integrantes')
    : location === 'rehearsal' ? actionButton('rehearse','Ensaiar','Pratique na sala')+actionButton('compose','Compor','Desenvolva arranjos')
    : location === 'studio' ? actionButton('record','Gravar demo / faixa','Grave uma composição pronta')
    : location === 'venue' ? actionButton('show','Tocar ao vivo','Apresente-se no palco')+actionButton('socialize','Socializar','Conheça a cena')
    : location === 'music-shop' ? ['guitar|Guitarra|180','bass|Baixo|160','drums|Bateria|220','keyboard|Teclado|200','microphone|Microfone|90'].map(x=>{const [id,label,price]=x.split('|');return '<button data-action="buy-instrument" data-value="'+id+'"><strong>'+label+'</strong><small>Comprar · R$ '+price+'</small></button>';}).join('')
    : actionButton('socialize','Socializar','Conheça pessoas e lançamentos');
  const locationPanel = '<section class="sim-panel"><div class="sim-panel-heading"><div><p class="sim-kicker">LOCAL ATUAL</p><h2>'+locationNames[location]+'</h2></div><button class="text-button" data-action="career-map">MAPA DA CIDADE ↗</button></div><div class="sim-activity-grid">'+locationActions+'</div>'+(location==='studio'?'<p class="sim-hint">Lançamento de álbum exige três faixas gravadas.</p><button class="sim-choice" data-action="release-album">Lançar álbum · R$ +250</button>':'')+'</section>';
  const healthMetrics = [['FÍSICA', health.physical], ['MENTAL', health.mental], ['COORDENAÇÃO', health.coordination], ['INTOXICAÇÃO', health.intoxication], ['DEPENDÊNCIA', health.dependency]] as const;
  const healthPanel = '<section class="sim-panel sim-health"><div class="sim-panel-heading"><div><p class="sim-kicker">SAÚDE DO PERSONAGEM</p><h2>Condição geral</h2></div><span>RECUPERAÇÃO GRADUAL</span></div><div class="sim-health-grid">'+healthMetrics.map(([label,value]) => '<div class="sim-health-stat"><div><span>'+label+'</span><b>'+value+'%</b></div><i><em class="'+(label==='INTOXICAÇÃO'||label==='DEPENDÊNCIA'?'is-risk':'')+'" style="width:'+value+'%"></em></i></div>').join('')+'</div></section>';
  const substancePanel = location === 'apartment' ? '<section class="sim-panel"><div class="sim-panel-heading"><div><p class="sim-kicker">ROLEPLAY</p><h2>Consumo e consequências</h2></div></div><p class="sim-empty">Efeitos temporários alteram energia e humor, mas podem prejudicar saúde, coordenação e aumentar dependência.</p><div class="sim-choice-grid"><button class="sim-choice" data-action="consume" data-value="energy-drink">Energético</button><button class="sim-choice" data-action="consume" data-value="alcohol">Bebida alcoólica</button><button class="sim-choice" data-action="consume" data-value="cannabis">Cannabis</button><button class="sim-choice" data-action="consume" data-value="stimulant">Estimulante</button></div></section>' : '';
  const recruitable = getRecruitableMembers(save);
  const romancePanel = renderRomancePanel(save, location);
  const eventPanel = state.pendingEvent ? `<section class="sim-challenge sim-event"><p class="sim-kicker">ACONTECIMENTO DA BANDA</p><h3>${safe(state.pendingEvent.title)}</h3><p>${safe(state.pendingEvent.description)}</p><div class="sim-choice-grid">${state.pendingEvent.choices.map((choice) => `<button class="sim-choice" data-action="sim-event" data-value="${choice.id}">${safe(choice.label)}</button>`).join('')}</div></section>` : '';
  const members = state.members.length ? state.members.map((member) => `<article class="sim-member"><div class="sim-member-head"><div><strong>${safe(member.name)}</strong><small>${safe(member.instrument)} · ${safe(member.trait)}</small></div><b>${member.bond}%</b></div><div class="sim-member-bond"><i style="width:${member.bond}%"></i></div><div class="sim-member-actions"><button data-action="sim-member" data-member="${member.id}" data-value="talk">Conversar</button><button data-action="sim-member" data-member="${member.id}" data-value="encourage">Apoiar</button><button data-action="sim-member" data-member="${member.id}" data-value="practice">Praticar</button></div></article>`).join('') : '<p class="sim-empty">Você ainda não recrutou ninguém. Comece a montar sua formação.</p>';
  const recruitment = recruitable.length && state.members.length < 3 ? recruitable.map((member) => `<button class="sim-recruit" data-action="sim-recruit" data-value="${member.id}"><span><strong>${safe(member.name)}</strong><small>${safe(member.instrument)} · ${safe(member.trait)}</small></span><b>R$ 90 +</b></button>`).join('') : '<p class="sim-empty">Limite de integrantes atingido ou todos os músicos disponíveis já foram convidados.</p>';
  const challengePanel = !challenge ? '' : challenge.type === 'composition'
    ? (() => {
      const stage = challenge.stage ?? 'theme';
      const options = stage === 'theme' ? ['Cidade','Liberdade','Memórias','Conflito'] : stage === 'arrangement' ? ['Acústico','Pesado','Eletrônico','Minimalista'] : ['Refrão marcante','Narrativa','Instrumental','Experimental'];
      const heading = stage === 'theme' ? 'Escolha o tema central' : stage === 'arrangement' ? 'Defina a arquitetura sonora' : 'Crie a assinatura da música';
      const prompt = stage === 'theme' ? 'O tema define o campo emocional e a direção da letra.' : stage === 'arrangement' ? 'O arranjo determina a textura e influencia a qualidade final.' : 'A última escolha define como a música será lembrada.';
      return `<section class="sim-challenge sim-studio-game"><p class="sim-kicker">OFICINA DE COMPOSIÇÃO · ETAPA ${challenge.step + 1}/3</p><h3>${heading}</h3><p>${prompt}</p><div class="sim-game-progress"><i style="width:${Math.round((challenge.step / 3) * 100)}%"></i></div><div class="sim-choice-grid">${options.map((value) => `<button class="sim-choice" data-action="sim-theme" data-value="${value}">${value}</button>`).join('')}</div><small>Escolhas: ${(challenge.selections ?? []).join(' / ') || 'Aguardando tema'}</small></section>`;
    })()
    : challenge.type === 'mixing'
      ? (() => {
        const stage = challenge.stage ?? 'balance';
        const options = stage === 'balance' ? ['Equilibrada','Voz em destaque','Guitarras à frente'] : stage === 'effects' ? ['Ambiente','Seca','Saturada'] : ['Quente','Dinâmica','Alta pressão'];
        const heading = stage === 'balance' ? 'Construa o balanço da mix' : stage === 'effects' ? 'Escolha o tratamento de efeitos' : 'Finalize a masterização';
        const prompt = stage === 'balance' ? 'Organize a hierarquia entre voz e instrumentos.' : stage === 'effects' ? 'A ambiência muda a profundidade e a personalidade da gravação.' : 'A masterização define o impacto e a dinâmica percebida.';
        return `<section class="sim-challenge sim-studio-game"><p class="sim-kicker">SESSÃO DE ESTÚDIO · ETAPA ${challenge.step + 1}/3</p><h3>${heading}</h3><p>${prompt}</p><div class="sim-game-progress"><i style="width:${Math.round((challenge.step / 3) * 100)}%"></i></div><div class="sim-choice-grid">${options.map((value) => `<button class="sim-choice" data-action="sim-mix" data-value="${value}">${value}</button>`).join('')}</div><small>Configuração: ${(challenge.selections ?? []).join(' / ') || 'Sem ajustes'}</small></section>`;
      })()
      : `<section class="sim-challenge sim-rhythm-game"><div class="sim-rhythm-heading"><div><p class="sim-kicker">${challenge.type === 'performance' ? 'SHOW AO VIVO' : 'MINIGAME DE RITMO'}</p><h3>${challenge.type === 'performance' ? 'Segure o palco' : 'Ensaio de precisão'}</h3></div><div class="sim-combo"><small>MELHOR COMBO</small><b>x${challenge.bestStreak ?? 0}</b></div></div><p>Leia a sequência e mantenha uma cadência regular entre os toques. O primeiro toque inicia a contagem; depois, mire em intervalos de 500 ms. Erros quebram o combo e o timing influencia a nota final.</p><div class="sim-pattern">${challenge.pattern?.map((note, index) => `<span class="${index < challenge.step ? 'is-done' : index === challenge.step ? 'is-current' : ''}">${note}</span>`).join('')}</div><div class="sim-choice-grid sim-notes">${['E','A','D','G'].map((note) => `<button class="sim-choice" data-action="sim-note" data-value="${note}">${note}</button>`).join('')}</div><div class="sim-rhythm-stats"><span>ETAPA <b>${challenge.step + 1}/${challenge.pattern?.length ?? 0}</b></span><span>ACERTOS <b>${challenge.score}</b></span><span>ERROS <b>${challenge.mistakes ?? 0}</b></span><span>COMBO <b>x${challenge.streak ?? 0}</b></span><span>TEMPO <b>${challenge.timingHits ? Math.round((challenge.timingScore ?? 0) / challenge.timingHits) : '—'}%</b></span></div></section>`;
  const songs = state.songs.length ? state.songs.map((song) => `<article class="sim-song"><div><strong>${safe(song.title)}</strong><small>${safe(song.theme)} · ${safe(song.arrangement ?? 'Arranjo pendente')} · ${safe(song.hook ?? 'Refrão pendente')} · ${song.recorded ? 'Gravada' : 'Demo não gravada'}</small></div><b>${song.quality}%</b></article>`).join('') : '<p class="sim-empty">Você ainda não compôs nenhuma música.</p>';
  return `
    <div class="text-career-screen">
      <header class="sim-header"><button class="back-button" data-action="home">← MENU</button><div><p class="sim-kicker">CARREIRA MUSICAL · SLOT ${save.slotId}</p><h1>Seu próximo <span>capítulo.</span></h1></div><div class="sim-day"><small>DIA</small><strong>${save.day}</strong><span>${clock(save.apartment?.clockMinutes ?? 540)}</span></div></header>
      <section class="sim-overview">
        <div class="sim-player"> ${renderPortrait(portrait.id, 'sim-avatar', `Retrato de ${save.character.stageName}`, save.character.appearance)}<div><small>ARTISTA</small><strong>${safe(save.character.stageName)}</strong><span>${safe(save.character.genre)} · ${safe(save.character.instrument)}</span></div></div>
        <div class="sim-resource"><small>DINHEIRO</small><strong>R$ ${save.cash.toLocaleString('pt-BR')}</strong></div>
        <div class="sim-resource"><small>REPUTAÇÃO</small><strong>${save.reputation}</strong></div>
      </section>
      <section class="sim-vitals">
        ${[['ENERGIA',state.energy],['HUMOR',state.mood],['SINTONIA',state.chemistry],['TÉCNICA',state.musicianship]].map(([label,value]) => `<div class="sim-vital"><div><small>${label}</small><b>${value}%</b></div><span><i style="width:${value}%"></i></span></div>`).join('')}
      </section>
      ${famePanel}
      ${renderManagerPanel({ ...save, gameplay: state })}
      ${locationPanel}
      ${healthPanel}
      ${substancePanel}
      ${romancePanel}
      ${eventPanel}
      ${challengePanel}
      <div class="sim-main-grid">
        <section class="sim-panel sim-songs"><div class="sim-panel-heading"><div><p class="sim-kicker">REPERTÓRIO</p><h2>Suas músicas</h2></div><b>${state.songs.length}</b></div><div class="sim-song-list">${songs}${(state.albums ?? []).map(album => '<article class="sim-song"><div><strong>'+safe(album.title)+'</strong><small>Álbum lançado · '+album.trackIds.length+' faixas</small></div><b>'+album.quality+'%</b></article>').join('')}</div></section>
      </div>
      <div class="sim-main-grid sim-band-grid"><section class="sim-panel"><div class="sim-panel-heading"><div><p class="sim-kicker">FORMAÇÃO</p><h2>Integrantes</h2></div><b>${state.members.length}/3</b></div><div class="sim-member-list">${members}</div></section><section class="sim-panel"><div class="sim-panel-heading"><div><p class="sim-kicker">RECRUTAMENTO</p><h2>Conheça músicos</h2></div></div><div class="sim-recruit-list">${recruitment}</div><small class="sim-hint">Entrada: R$ 90 · máximo de três integrantes além do protagonista.</small></section></div>
      <section class="sim-panel sim-journal"><div class="sim-panel-heading"><div><p class="sim-kicker">REGISTRO DA CARREIRA</p><h2>Últimos acontecimentos</h2></div></div><ol>${state.log.slice().reverse().map((entry) => `<li>${safe(entry)}</li>`).join('')}</ol></section>
      <footer class="sim-footer"><span>SEU PROGRESSO É SALVO AUTOMATICAMENTE NESTE NAVEGADOR.</span><div class="sim-footer-actions"><button class="text-button" data-action="enter-apartment">APARTAMENTO DA BANDA <span>↗</span></button><button class="text-button" data-action="career-map">MAPA DA CIDADE <span>→</span></button></div></footer>
    </div>`;
}
