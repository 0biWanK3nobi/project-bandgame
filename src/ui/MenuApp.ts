import { DEFAULT_OPEN_PEEPS_APPEARANCE, OPEN_PEEPS_ACCESSORIES, OPEN_PEEPS_EXPRESSIONS, OPEN_PEEPS_FACIAL_HAIR, OPEN_PEEPS_HEADS, isOpenPeepsAppearance } from '../data/appearance';
import {
  GENRES,
  INSTRUMENTS,
  PORTRAITS,
  type CharacterProfile,
  type Difficulty,
  type GameSettings,
  type SlotId,
  type SlotSummary
} from '../data/types';
import { createBrowserSaveService, type SaveService } from '../services/SaveService';
import { renderPortrait } from './Portrait';
import { renderCareerMap } from './CareerMap';
import type { OpenPeepsAppearance } from '../data/types';
import { KENNEY_ASSET_URLS, renderKenneyPrompt } from './KenneyAssets';
import { GAME_EVENTS } from '../game/SceneKeys';
import { beginActivity, finishRecording, playRhythmNote, chooseSongTheme, chooseSongTitle, recruitMember, interactWithMember, resolveBandEvent, travelToLocation, consumeSubstance, buyInstrument, sellInstrument, equipInstrument, selectRecordingInstrument, repairInstrument, releaseAlbum, releaseDemo, releaseSingle, type Activity } from '../gameplay/Simulation';
import { renderTextCareer } from './TextCareerScreen';
import { renderCareerNavigation, type CareerTab } from './CareerNavigation';
import { travelToCity } from '../gameplay/FameSystem';
import { respondToManagerOffer } from '../gameplay/ManagerSystem';

type Screen = 'home' | 'new-career' | 'load' | 'character' | 'career' | 'map' | 'settings' | 'credits';

const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character] ?? character);

const formatDate = (value: string): string => new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short', timeStyle: 'short'
}).format(new Date(value));

export class MenuApp {
  private readonly saves: SaveService;
  private screen: Screen = 'home';
  private selectedSlot: SlotId | null = null;
  private replacing = false;
  private activeSlot: SlotId | null = null;
  private rhythmLastTapAt: number | null = null;
  private selectedMapPlace = 'home';
  private mapFilter = 'all';
  private selectedPortrait = 'peep-84';
  private settings: GameSettings;
  private mounted = false;
  private careerTab: CareerTab = 'home';
  private readonly clickHandler = (event: Event): void => this.handleClick(event);
  private readonly submitHandler = (event: Event): void => this.handleSubmit(event);
  private readonly changeHandler = (event: Event): void => this.handleChange(event);
  private readonly inputHandler = (event: Event): void => this.handlePreviewInput(event);

  constructor(private readonly root: HTMLElement, saves?: SaveService) {
    this.saves = saves ?? createBrowserSaveService();
    this.settings = this.saves.loadSettings();
  }

  mount(): void {
    if (this.mounted) return;
    this.mounted = true;
    this.root.addEventListener('click', this.clickHandler);
    this.root.addEventListener('submit', this.submitHandler);
    this.root.addEventListener('change', this.changeHandler);
    this.root.addEventListener('input', this.inputHandler);
    this.root.style.setProperty('--kenney-square', `url("${KENNEY_ASSET_URLS.buttonSquare}")`);
    this.root.style.setProperty('--kenney-rectangle', `url("${KENNEY_ASSET_URLS.buttonRectangle}")`);
    this.applySettings();
    this.render();
  }

  destroy(): void {
    if (!this.mounted) return;
    this.root.removeEventListener('click', this.clickHandler);
    this.root.removeEventListener('submit', this.submitHandler);
    this.root.removeEventListener('change', this.changeHandler);
    this.root.removeEventListener('input', this.inputHandler);
    this.mounted = false;
  }

  private render(): void {
    this.root.innerHTML = `
      <div class="app-shell">
        <header class="topbar">
          <button class="brand" data-action="home" aria-label="Voltar ao menu principal">
            <span class="brand-mark">B<span>.</span></span><span class="brand-name">BANDGAME</span>
          </button>
          <div class="topbar-right"><span class="build-label">EARLY DEVELOPMENT</span><span class="status-dot" aria-label="Interface carregada"></span></div>
        </header>
        <section class="screen screen-${this.screen}">${this.renderScreen()}</section>
        <footer class="footer"><span>UMA VIDA. UMA BANDA. MILHARES DE HISTÓRIAS.</span><span>VERSÃO 0.3.0</span></footer>
      </div>`;
  }

  private renderScreen(): string {
    switch (this.screen) {
      case 'home': return this.renderHome();
      case 'new-career': return this.renderNewCareer();
      case 'load': return this.renderLoad();
      case 'character': return this.renderCharacter();
      case 'career': return this.renderCareer();
      case 'map': return this.renderMap();
      case 'settings': return this.renderSettings();
      case 'credits': return this.renderCredits();
    }
  }

  private renderHome(): string {
    const slots = this.saves.listSlots();
    const mostRecent = [...slots].filter((item) => item.save)
      .sort((a, b) => new Date(b.save!.updatedAt).getTime() - new Date(a.save!.updatedAt).getTime())[0];
    return `
      <div class="home-layout">
        <div class="hero-copy">
          <p class="eyebrow"><span></span> SUA JORNADA COMEÇA AQUI</p>
          <h1>O palco não<br>vai esperar<span>.</span></h1>
          <p class="hero-description">Comece pequeno. Encontre sua sonoridade. Construa uma banda. E descubra até onde sua música pode chegar.</p>
          <div class="main-actions">
            <button class="button button-primary button-wide" data-action="continue" ${mostRecent ? '' : 'disabled'}><span>${mostRecent ? 'CONTINUAR CARREIRA' : 'NENHUMA CARREIRA ATIVA'}</span><b>↗</b></button>
            <button class="button button-secondary button-wide" data-action="new-career"><span>NOVA CARREIRA</span><b>＋</b></button>
            <button class="text-button" data-action="load">CARREGAR UM JOGO EXISTENTE <span>→</span></button>
          </div>
          <div class="hero-note"><span class="note-line"></span><span>O primeiro show começa com uma decisão.</span></div>
        </div>
        <aside class="save-panel">
          <div class="panel-heading"><div><p class="eyebrow">SEU ARQUIVO</p><h2>Carreiras</h2></div><span class="slot-count">${slots.filter((slot) => slot.save).length}/3</span></div>
          <div class="slot-list">${slots.map((slot) => this.renderSlotCard(slot, 'home')).join('')}</div>
          <div class="panel-footnote"><span class="tiny-lock">▣</span> Salvamentos armazenados neste navegador</div>
        </aside>
      </div>
      <nav class="bottom-nav" aria-label="Menu principal"><button data-action="settings">CONFIGURAÇÕES</button><span>·</span><button data-action="credits">CRÉDITOS</button></nav>`;
  }

  private renderSlotCard(slot: SlotSummary, context: 'home' | 'new' | 'load'): string {
    const save = slot.save;
    if (!save) {
      const action = context === 'load' ? '' : 'choose-slot';
      return `<article class="slot-card slot-empty">
        <div class="slot-empty-art"><span>${slot.slotId}</span><i>+</i></div>
        <div class="slot-info"><strong>Slot ${slot.slotId}</strong><span>Espaço disponível</span><small>Uma nova carreira começa aqui</small></div>
        ${action ? `<button class="slot-action" data-action="${action}" data-slot="${slot.slotId}" aria-label="Criar carreira no slot ${slot.slotId}">＋</button>` : '<span class="slot-empty-label">VAZIO</span>'}
      </article>`;
    }
    const portrait = PORTRAITS.find((item) => item.id === save.character.portrait) ?? PORTRAITS[0];
    const action = context === 'new' ? 'choose-slot' : 'open-slot';
    return `<article class="slot-card slot-filled">
      <div class="slot-avatar-frame">${renderPortrait(portrait.id, 'slot-avatar', `Retrato de ${save.character.stageName}`, save.character.appearance)}</div>
      <div class="slot-info"><strong>${escapeHtml(save.character.stageName)}</strong><span>${escapeHtml(save.character.genre)} · Dia ${save.day}</span><small>Slot ${slot.slotId} · ${formatDate(save.updatedAt)}</small><span class="slot-progress"><i style="--progress:${Math.min(100, save.reputation)}%"></i></span></div>
      <button class="slot-action" data-action="${action}" data-slot="${slot.slotId}" aria-label="${context === 'new' ? 'Substituir' : 'Abrir'} slot ${slot.slotId}">→</button>
    </article>`;
  }

  private renderNewCareer(): string {
    const slots = this.saves.listSlots();
    return `<div class="subscreen"><button class="back-button" data-action="home">← VOLTAR</button>
      <p class="eyebrow">NOVA JORNADA / 01</p><h1>Escolha seu<br><span>espaço.</span></h1>
      <p class="subscreen-copy">Cada slot guarda uma carreira independente. Se escolher um slot ocupado, será necessário confirmar a substituição.</p>
      <div class="slot-grid">${slots.map((slot) => this.renderSlotCard(slot, 'new')).join('')}</div></div>`;
  }

  private renderLoad(): string {
    const slots = this.saves.listSlots();
    return `<div class="subscreen"><button class="back-button" data-action="home">← VOLTAR</button>
      <p class="eyebrow">ARQUIVO / CARREGAR</p><h1>Retome de<br><span>onde parou.</span></h1>
      <p class="subscreen-copy">Selecione uma carreira salva neste navegador.</p>
      <div class="slot-grid">${slots.map((slot) => this.renderSlotCard(slot, 'load')).join('')}</div></div>`;
  }

  private renderCharacter(): string {
    const selected = PORTRAITS.find((portrait) => portrait.id === this.selectedPortrait) ?? PORTRAITS[0];
    const defaultAppearance = DEFAULT_OPEN_PEEPS_APPEARANCE;
    const makeOptions = (values: readonly string[], selectedValue: string) => values.map((value) => `<option value="${value}" ${value === selectedValue ? 'selected' : ''}>${value.replace(/[A-Z]/g, (letter) => ` ${letter}`).replace(/^./, (letter) => letter.toUpperCase())}</option>`).join('');
    const portraits = PORTRAITS.map((portrait) => `<label class="portrait-option">
      <input type="radio" name="portrait" value="${portrait.id}" ${portrait.id === this.selectedPortrait ? 'checked' : ''}>
      <span class="portrait-option-art">${renderPortrait(portrait.id, '', portrait.label)}</span><small>${portrait.label}</small>
    </label>`).join('');
    return `
      <div class="subscreen character-screen">
        <button class="back-button" data-action="new-career">← TROCAR SLOT</button>
        <p class="eyebrow">NOVA JORNADA / 02 · SLOT ${this.selectedSlot}</p>
        <h1>Quem vai subir<br><span>ao palco?</span></h1>
        <p class="subscreen-copy">Crie seu músico. A identidade escolhida acompanhará toda a sua trajetória.</p>
        <form id="character-form" class="character-form">
          <div class="character-creation-layout">
            <div class="character-preview" aria-live="polite">
              <div class="preview-stage"><div class="preview-light"></div><div class="preview-portrait" data-preview-portrait>${renderPortrait(selected.id, 'preview-portrait-art', 'Prévia do músico', selected.id.startsWith('peep-') ? defaultAppearance : undefined)}</div></div>
              <div class="preview-caption"><span>PRÉVIA DO MÚSICO</span><strong data-preview-name>Seu nome artístico</strong><small data-preview-role>Rock · Vocalista</small></div>
              <div class="preview-tag">IDENTIDADE EM CONSTRUÇÃO</div>
            </div>
            <div class="character-fields">
              <div class="form-section">
                <div class="form-section-title"><span>01</span><strong>IDENTIDADE</strong></div>
                <div class="form-grid">
                  <label class="field"><span>Nome</span><input name="realName" maxlength="32" minlength="2" placeholder="Seu nome" required autocomplete="given-name"></label>
                  <label class="field"><span>Nome artístico</span><input name="stageName" maxlength="24" minlength="2" placeholder="Como o mundo vai te conhecer" required></label>
                  <label class="field field-small"><span>Idade</span><input name="age" type="number" min="18" max="65" value="21" required></label>
                </div>
              </div>
              <div class="form-section">
                <div class="form-section-title"><span>02</span><strong>SUA SONORIDADE</strong></div>
                <div class="form-grid">
                  <label class="field"><span>Gênero musical</span><select name="genre">${GENRES.map((genre) => `<option value="${genre}">${genre}</option>`).join('')}</select></label>
                  <label class="field"><span>Instrumento / função</span><select name="instrument">${INSTRUMENTS.map((instrument) => `<option value="${instrument}">${instrument}</option>`).join('')}</select></label>
                </div>
              </div>
              <div class="form-section appearance-section"><div class="form-section-title"><span>03</span><strong>APARÊNCIA</strong></div><div class="portrait-picker">${portraits}</div><div class="appearance-editor"><div class="appearance-editor-heading"><strong>EDITOR OPEN PEEPS</strong><small>Combine os elementos e acompanhe a prévia em tempo real.</small></div><div class="appearance-control-grid">
                <label class="field"><span>Cabelo / cabeça</span><select name="headVariant">${makeOptions(OPEN_PEEPS_HEADS, defaultAppearance.headVariant)}</select></label>
                <label class="field"><span>Expressão</span><select name="expressionVariant">${makeOptions(OPEN_PEEPS_EXPRESSIONS, defaultAppearance.expressionVariant)}</select></label>
                <label class="field"><span>Barba / bigode</span><select name="facialHairVariant"><option value="">Sem pelos faciais</option>${makeOptions(OPEN_PEEPS_FACIAL_HAIR, defaultAppearance.facialHairVariant)}</select></label>
                <label class="field"><span>Acessório</span><select name="accessoriesVariant"><option value="">Sem acessório</option>${makeOptions(OPEN_PEEPS_ACCESSORIES, defaultAppearance.accessoriesVariant)}</select></label>
                <label class="field"><span>Tom de pele</span><input type="color" name="skinColor" value="${defaultAppearance.skinColor}"></label>
                <label class="field"><span>Cor da roupa</span><input type="color" name="clothingColor" value="${defaultAppearance.clothingColor}"></label>
                <label class="field"><span>Cor do fundo</span><input type="color" name="backgroundColor" value="${defaultAppearance.backgroundColor}"></label>
                <label class="field"><span>Pelos faciais</span><select name="facialHairProbability"><option value="0">Desativados</option><option value="100">Ativados</option></select></label>
                <label class="field"><span>Acessórios</span><select name="accessoriesProbability"><option value="0">Desativados</option><option value="100">Ativados</option></select></label>
              </div></div></div>
            </div>
          </div>
          <div class="form-section">
            <div class="form-section-title"><span>04</span><strong>DIFICULDADE DA CARREIRA</strong></div>
            <div class="difficulty-options">
              <label><input type="radio" name="difficulty" value="Relaxada"><span><b>Relaxada</b><small>Mais espaço para experimentar.</small></span></label>
              <label><input type="radio" name="difficulty" value="Clássica" checked><span><b>Clássica</b><small>Desafio equilibrado.</small></span></label>
              <label><input type="radio" name="difficulty" value="Implacável"><span><b>Implacável</b><small>Cada decisão tem um peso maior.</small></span></label>
            </div>
          </div>
          <p class="form-error" id="form-error" role="alert"></p>
          <div class="form-actions"><span>Slot selecionado: <strong>${this.selectedSlot}</strong></span><div class="form-submit-group">${renderKenneyPrompt("enter", "ATALHO")}<button class="button button-primary" type="submit"><span>COMEÇAR CARREIRA</span><b>↗</b></button></div></div>
        </form>
      </div>`;
  }

  private renderCareer(): string {
    const save = this.activeSlot ? this.saves.getSlot(this.activeSlot) : null;
    if (!save) { this.screen = 'home'; return this.renderHome(); }
    return renderCareerNavigation(renderTextCareer(save), this.careerTab);
  }

  private renderMap(): string {
    const save = this.activeSlot ? this.saves.getSlot(this.activeSlot) : null;
    if (!save) { this.screen = 'home'; return this.renderHome(); }
    return renderCareerMap(save, this.selectedMapPlace, this.mapFilter);
  }

  private renderSettings(): string {
    return `<div class="subscreen"><button class="back-button" data-action="home">← VOLTAR</button><p class="eyebrow">PREFERÊNCIAS</p><h1>Do seu<br><span>jeito.</span></h1>
      <div class="settings-panel">
        <label class="setting-row"><span><strong>Reduzir animações</strong><small>Minimiza movimentos e transições da interface.</small></span><input type="checkbox" name="reducedMotion" ${this.settings.reducedMotion ? 'checked' : ''}></label>
        <label class="setting-row"><span><strong>Tamanho da interface</strong><small>Amplia textos e controles.</small></span><select name="interfaceScale"><option value="normal" ${this.settings.interfaceScale === 'normal' ? 'selected' : ''}>Padrão</option><option value="large" ${this.settings.interfaceScale === 'large' ? 'selected' : ''}>Ampliado</option></select></label>
      </div><p class="settings-note" id="settings-note" role="status">As preferências são salvas neste navegador.</p></div>`;
  }

  private renderCredits(): string {
    return `<div class="subscreen"><button class="back-button" data-action="home">← VOLTAR</button><p class="eyebrow">BANDGAME / INFORMAÇÕES</p><h1>Feito para<br><span>quem vive música.</span></h1>
      <div class="credits-panel"><p><strong>BandGame</strong><br>Simulador de carreira musical em desenvolvimento.</p><p><strong>Engine</strong><br>Phaser · TypeScript · Vite</p><p><strong>Arte da tela inicial</strong><br>Retratos vetoriais originais e atmosfera procedural.</p><p><strong>Referências técnicas</strong><br>Documentação oficial do Phaser.</p></div></div>`;
  }

  private handleClick(event: Event): void {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
    if (!target || target.hasAttribute('disabled')) return;
    const action = target.dataset.action;
    const slot = target.dataset.slot as SlotId | undefined;
    switch (action) {
      case 'home': this.screen = 'home'; this.selectedSlot = null; break;
      case 'career-tab': {
        const tab = target.dataset.tab as CareerTab | undefined;
        if (tab && ['home', 'band', 'music', 'career', 'agenda', 'more'].includes(tab)) this.careerTab = tab;
        break;
      }
      case 'new-career': this.screen = 'new-career'; break;
      case 'load': this.screen = 'load'; break;
      case 'enter-apartment':
        if (this.activeSlot) {
          window.dispatchEvent(new CustomEvent('bandgame:open-apartment', {
            detail: { slotId: this.activeSlot }
          }));
        }
        break;
      case 'sim-activity': {
        if (this.activeSlot) {
          const save = this.saves.getSlot(this.activeSlot);
          if (save) {
            const activity = target.dataset.value as Activity;
            const updated = beginActivity(save, activity);
            if (updated !== save && (activity === 'rehearse' || activity === 'show')) this.rhythmLastTapAt = null;
            this.saves.updateCareer(updated);
          }
        }
        break;
      }
      case 'sim-note': {
        if (this.activeSlot) {
          const save = this.saves.getSlot(this.activeSlot);
          if (save) {
            const now = performance.now();
            const isFirstTap = this.rhythmLastTapAt === null;
            const interval = isFirstTap ? 500 : now - this.rhythmLastTapAt!;
            this.rhythmLastTapAt = now;
            const deviation = Math.abs(interval - 500);
            const timingQuality = isFirstTap ? 0.75 : deviation <= 90 ? 1 : deviation <= 180 ? 0.75 : deviation <= 300 ? 0.4 : 0.1;
            const updated = playRhythmNote(save, target.dataset.value ?? '', timingQuality);
            if (updated !== save && !updated.gameplay?.challenge) this.rhythmLastTapAt = null;
            this.saves.updateCareer(updated);
          }
        }
        break;
      }
      case 'sim-theme': {
        if (this.activeSlot) {
          const save = this.saves.getSlot(this.activeSlot);
          if (save) this.saves.updateCareer(chooseSongTheme(save, target.dataset.value ?? ''));
        }
        break;
      }
      case 'sim-song-title': {
        if (this.activeSlot) {
          const save = this.saves.getSlot(this.activeSlot);
          if (save) this.saves.updateCareer(chooseSongTitle(save, target.dataset.value ?? ''));
        }
        break;
      }
      case 'sim-custom-title': {
        if (this.activeSlot) {
          const save = this.saves.getSlot(this.activeSlot);
          if (save) {
            const title = window.prompt('Nome da música (até 80 caracteres):');
            if (title !== null) this.saves.updateCareer(chooseSongTitle(save, title));
          }
        }
        break;
      }
      case 'sim-mix': {
        if (this.activeSlot) {
          const save = this.saves.getSlot(this.activeSlot);
          if (save) this.saves.updateCareer(finishRecording(save, target.dataset.value ?? ''));
        }
        break;
      }
      case 'sim-recruit': {
        if (this.activeSlot) {
          const save = this.saves.getSlot(this.activeSlot);
          if (save) this.saves.updateCareer(recruitMember(save, target.dataset.value ?? ''));
        }
        break;
      }
      case 'sim-member': {
        if (this.activeSlot) {
          const save = this.saves.getSlot(this.activeSlot);
          const memberId = target.dataset.member ?? '';
          const actionType = target.dataset.value;
          if (save && (actionType === 'talk' || actionType === 'encourage' || actionType === 'practice')) {
            this.saves.updateCareer(interactWithMember(save, memberId, actionType));
          }
        }
        break;
      }
      case 'sim-event': {
        if (this.activeSlot) {
          const save = this.saves.getSlot(this.activeSlot);
          if (save) this.saves.updateCareer(resolveBandEvent(save, target.dataset.value ?? ''));
        }
        break;
      }
      case 'consume': { if (this.activeSlot) { const save=this.saves.getSlot(this.activeSlot); if(save) this.saves.updateCareer(consumeSubstance(save,target.dataset.value??'')); } break; }
      case 'buy-instrument': { if (this.activeSlot) { const save=this.saves.getSlot(this.activeSlot); if(save) this.saves.updateCareer(buyInstrument(save,target.dataset.value??'')); } break; }
      case 'sell-instrument': { if(this.activeSlot){const save=this.saves.getSlot(this.activeSlot);if(save)this.saves.updateCareer(sellInstrument(save,target.dataset.value??''));}break; }
      case 'equip-instrument': { if(this.activeSlot){const save=this.saves.getSlot(this.activeSlot);if(save)this.saves.updateCareer(equipInstrument(save,target.dataset.value??''));}break; }
      case 'recording-instrument': { if(this.activeSlot){const save=this.saves.getSlot(this.activeSlot);if(save)this.saves.updateCareer(selectRecordingInstrument(save,target.dataset.value??''));}break; }
      case 'repair-instrument': { if(this.activeSlot){const save=this.saves.getSlot(this.activeSlot);if(save)this.saves.updateCareer(repairInstrument(save,target.dataset.value??''));}break; }
      case 'release-demo': { if(this.activeSlot){const save=this.saves.getSlot(this.activeSlot);if(save)this.saves.updateCareer(releaseDemo(save,target.dataset.value??''));}break; }
      case 'release-single': { if(this.activeSlot){const save=this.saves.getSlot(this.activeSlot);if(save)this.saves.updateCareer(releaseSingle(save,target.dataset.value??''));}break; }
      case 'release-album': { if (this.activeSlot) { const save=this.saves.getSlot(this.activeSlot); if(save) this.saves.updateCareer(releaseAlbum(save,window.prompt('Nome do álbum:')??'')); } break; }
      case 'visit-place': { if (this.activeSlot) { const save=this.saves.getSlot(this.activeSlot); const map:Record<string,string>={home:'apartment','music-shop':'music-shop',rehearsal:'rehearsal',venue:'venue',studio:'studio','record-store':'record-store'}; const destination=map[target.dataset.place??'']; if(save&&destination){this.saves.updateCareer(travelToLocation(save,destination));this.screen='career';} } break; }
      case 'career-map': this.selectedMapPlace = 'home'; this.mapFilter = 'all'; this.screen = 'map'; break;
      case 'map-back': this.screen = 'career'; break;
      case 'map-place': this.selectedMapPlace = target.dataset.place ?? 'home'; break;
      case 'map-filter': this.mapFilter = target.dataset.filter ?? 'all'; break;
      case 'map-city': { if (this.activeSlot) { const save = this.saves.getSlot(this.activeSlot); if (save) { this.saves.updateCareer(travelToCity(save, target.dataset.city ?? '')); this.selectedMapPlace = 'home'; this.mapFilter = 'all'; } } break; }
      case 'manager-offer': {
        event.preventDefault();
        const offerId = target.dataset.offer?.trim() ?? '';
        const choice = target.dataset.choice;
        if (!this.activeSlot || !offerId || (choice !== 'accept' && choice !== 'decline')) break;
        const save = this.saves.getSlot(this.activeSlot);
        if (!save) break;
        const updated = respondToManagerOffer(save, offerId, choice);
        this.saves.updateCareer(updated);
        break;
      }
      case 'settings': this.screen = 'settings'; break;
      case 'credits': this.screen = 'credits'; break;
      case 'continue': {
        const latest = this.saves.listSlots().filter((item) => item.save)
          .sort((a, b) => new Date(b.save!.updatedAt).getTime() - new Date(a.save!.updatedAt).getTime())[0];
        if (latest?.save) this.openCareer(latest.slotId);
        break;
      }
      case 'choose-slot': if (slot) this.chooseSlot(slot); break;
      case 'open-slot': if (slot) this.openCareer(slot); break;
      case 'delete-active':
        if (this.activeSlot && window.confirm('Excluir permanentemente esta carreira deste navegador?')) {
          this.saves.deleteCareer(this.activeSlot); this.activeSlot = null; this.screen = 'home';
        }
        break;
    }
    this.render();
  }

  private chooseSlot(slot: SlotId): void {
    const existing = this.saves.getSlot(slot);
    this.replacing = !!existing;
    if (existing && !window.confirm(`O slot ${slot} já contém "${existing.character.stageName}". Substituir esta carreira?`)) return;
    this.selectedSlot = slot;
    this.selectedPortrait = 'peep-84';
    this.screen = 'character';
  }

  showCareerAfterApartment(): void {
    this.screen = 'career';
    this.render();
  }

  showCareerMapAfterApartment(): void {
    this.screen = 'map';
    this.render();
  }

  private openCareer(slot: SlotId): void {
    if (!this.saves.getSlot(slot)) return;
    this.activeSlot = slot;
    this.careerTab = 'home';
    this.screen = 'career';
  }

  private handleSubmit(event: Event): void {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.id !== 'character-form') return;
    event.preventDefault();
    if (!this.selectedSlot) return;
    const formData = new FormData(form);
    const character: CharacterProfile = {
      realName: String(formData.get('realName') ?? '').trim(),
      stageName: String(formData.get('stageName') ?? '').trim(),
      age: Number(formData.get('age')),
      genre: String(formData.get('genre')) as CharacterProfile['genre'],
      instrument: String(formData.get('instrument')) as CharacterProfile['instrument'],
      portrait: String(formData.get('portrait') ?? this.selectedPortrait),
      appearance: this.readOpenPeepsAppearance(form),
      difficulty: String(formData.get('difficulty') ?? 'Clássica') as Difficulty
    };
    const error = this.validateCharacter(character);
    if (error) {
      const errorElement = this.root.querySelector<HTMLElement>('#form-error');
      if (errorElement) errorElement.textContent = error;
      return;
    }
    try {
      this.saves.createCareer(this.selectedSlot, character, this.replacing);
      this.activeSlot = this.selectedSlot; this.selectedSlot = null; this.replacing = false; this.screen = 'career'; this.render();
    } catch (saveError) {
      const errorElement = this.root.querySelector<HTMLElement>('#form-error');
      if (errorElement) errorElement.textContent = saveError instanceof Error ? saveError.message : 'Falha ao salvar a carreira.';
    }
  }

  private validateCharacter(character: CharacterProfile): string | null {
    if (character.realName.length < 2 || character.stageName.length < 2) return 'Preencha os nomes com pelo menos 2 caracteres.';
    if (!Number.isInteger(character.age) || character.age < 18 || character.age > 65) return 'A idade deve estar entre 18 e 65 anos.';
    if (!GENRES.includes(character.genre) || !INSTRUMENTS.includes(character.instrument)) return 'Selecione um gênero musical e uma função válidos.';
    if (!PORTRAITS.some((portrait) => portrait.id === character.portrait)) return 'Selecione uma aparência válida.';
    if (character.appearance && !isOpenPeepsAppearance(character.appearance)) return 'As opções de aparência são inválidas.';
    return null;
  }

  private handlePreviewInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;
    if (target.name === 'stageName') {
      const preview = this.root.querySelector<HTMLElement>('[data-preview-name]');
      if (preview) preview.textContent = target.value.trim() || 'Seu nome artístico';
    }
    if (target.name === 'genre' || target.name === 'instrument') this.updatePreviewRole();
    if (['headVariant','expressionVariant','facialHairVariant','accessoriesVariant','facialHairProbability','accessoriesProbability','skinColor','clothingColor','backgroundColor'].includes(target.name)) this.updateAppearancePreview();
  }

  private readOpenPeepsAppearance(form: HTMLFormElement): OpenPeepsAppearance | undefined {
    if (!this.selectedPortrait.startsWith('peep-')) return undefined;
    const data = new FormData(form);
    return {
      seed: DEFAULT_OPEN_PEEPS_APPEARANCE.seed,
      headVariant: String(data.get('headVariant') || DEFAULT_OPEN_PEEPS_APPEARANCE.headVariant),
      expressionVariant: String(data.get('expressionVariant') || DEFAULT_OPEN_PEEPS_APPEARANCE.expressionVariant),
      facialHairVariant: String(data.get('facialHairVariant') || ''),
      facialHairProbability: data.get('facialHairVariant') ? Number(data.get('facialHairProbability') ?? 0) : 0,
      accessoriesVariant: String(data.get('accessoriesVariant') || ''),
      accessoriesProbability: data.get('accessoriesVariant') ? Number(data.get('accessoriesProbability') ?? 0) : 0,
      skinColor: String(data.get('skinColor') || DEFAULT_OPEN_PEEPS_APPEARANCE.skinColor),
      clothingColor: String(data.get('clothingColor') || DEFAULT_OPEN_PEEPS_APPEARANCE.clothingColor),
      backgroundColor: String(data.get('backgroundColor') || DEFAULT_OPEN_PEEPS_APPEARANCE.backgroundColor)
    };
  }

  private updateAppearancePreview(): void {
    const form = this.root.querySelector<HTMLFormElement>('#character-form');
    const preview = this.root.querySelector<HTMLElement>('[data-preview-portrait]');
    if (!form || !preview || !this.selectedPortrait.startsWith('peep-')) return;
    const appearance = this.readOpenPeepsAppearance(form);
    if (appearance) preview.innerHTML = renderPortrait(this.selectedPortrait, 'preview-portrait-art', 'Prévia do músico', appearance);
  }

  private updatePreviewRole(): void {
    const genre = this.root.querySelector<HTMLSelectElement>('select[name="genre"]')?.value ?? 'Rock';
    const instrument = this.root.querySelector<HTMLSelectElement>('select[name="instrument"]')?.value ?? 'Vocalista';
    const preview = this.root.querySelector<HTMLElement>('[data-preview-role]');
    if (preview) preview.textContent = `${genre} · ${instrument}`;
  }

  private handleChange(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;
    if (target.name === 'portrait') {
      this.selectedPortrait = target.value;
      const preview = this.root.querySelector<HTMLElement>('[data-preview-portrait]');
      const selected = PORTRAITS.find((portrait) => portrait.id === this.selectedPortrait) ?? PORTRAITS[0];
      const form = this.root.querySelector<HTMLFormElement>('#character-form');
      const appearance = form && selected.id.startsWith('peep-') ? this.readOpenPeepsAppearance(form) : undefined;
      if (preview) preview.innerHTML = renderPortrait(selected.id, 'preview-portrait-art', 'Prévia do músico', appearance);
      this.root.querySelector<HTMLElement>('.appearance-editor')?.classList.toggle('is-disabled', !selected.id.startsWith('peep-'));
    } else if (target.name === 'genre' || target.name === 'instrument') {
      this.updatePreviewRole();
    } else if (target.name === 'reducedMotion') {
      this.settings = { ...this.settings, reducedMotion: (target as HTMLInputElement).checked }; this.persistSettings();
    } else if (target.name === 'interfaceScale') {
      this.settings = { ...this.settings, interfaceScale: target.value === 'large' ? 'large' : 'normal' }; this.persistSettings();
    }
  }

  private persistSettings(): void {
    try {
      this.saves.saveSettings(this.settings);
      this.applySettings();
      const note = this.root.querySelector<HTMLElement>('#settings-note');
      if (note) note.textContent = 'Preferências salvas neste navegador.';
    } catch (error) {
      this.settings = this.saves.loadSettings();
      this.applySettings();
      const reducedMotion = this.root.querySelector<HTMLInputElement>('input[name="reducedMotion"]');
      const interfaceScale = this.root.querySelector<HTMLSelectElement>('select[name="interfaceScale"]');
      if (reducedMotion) reducedMotion.checked = this.settings.reducedMotion;
      if (interfaceScale) interfaceScale.value = this.settings.interfaceScale;
      const note = this.root.querySelector<HTMLElement>('#settings-note');
      if (note) note.textContent = error instanceof Error ? error.message : 'Não foi possível salvar as preferências.';
    }
  }
  private applySettings(): void {
    document.documentElement.classList.toggle('reduced-motion', this.settings.reducedMotion);
    document.documentElement.classList.toggle('large-interface', this.settings.interfaceScale === 'large');
    const systemPrefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    window.dispatchEvent(new CustomEvent<boolean>(GAME_EVENTS.MOTION_PREFERENCE_CHANGED, {
      detail: this.settings.reducedMotion || systemPrefersReducedMotion
    }));
  }
}
