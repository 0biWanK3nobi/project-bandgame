import Phaser from 'phaser';
import { DEFAULT_APARTMENT_STATE, type ApartmentState, type CareerSave } from '../../data/types';
import { createBrowserSaveService, type SaveService } from '../../services/SaveService';
import { GAME_EVENTS, SCENE_KEYS } from '../SceneKeys';
import { APARTMENT_FURNITURE_FRAMES } from './ApartmentAssets';

const TILE = 16;
const COLS = 30;
const ROWS = 22;
const WORLD_WIDTH = COLS * TILE;
const WORLD_HEIGHT = ROWS * TILE;
const clamp = (value: number, min = 0, max = 100): number => Math.max(min, Math.min(max, value));
interface Hotspot { id: string; label: string; x: number; y: number; action: () => void; }
interface SceneData { save: CareerSave; }

export class ApartmentScene extends Phaser.Scene {
  private save!: CareerSave;
  private state!: ApartmentState;
  private saves!: SaveService;
  private player!: Phaser.GameObjects.Container;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private destination: Phaser.Math.Vector2 | null = null;
  private hotspots: Hotspot[] = [];
  private blocked: Phaser.Geom.Rectangle[] = [];
  private prompt!: Phaser.GameObjects.Text;
  private status!: Phaser.GameObjects.Text;
  private clock!: Phaser.GameObjects.Text;
  private message!: Phaser.GameObjects.Text;
  private exitLabel!: Phaser.GameObjects.Text;
  private lastMessageAt = 0;

  constructor() { super({ key: SCENE_KEYS.APARTMENT }); }

  preload(): void {
    this.load.image('apartment-furniture', '/assets/apartment/furniture.png');
    this.load.image('music-atlas', '/assets/music/bandgame-music-atlas.png');
    this.load.spritesheet('apartment-floors', '/assets/apartment/floors.png', { frameWidth: TILE, frameHeight: TILE });
  }

  create(data: SceneData): void {
    if (!data?.save) { this.game.events.emit(GAME_EVENTS.APARTMENT_EXIT); return; }
    this.scene.stop(SCENE_KEYS.ATMOSPHERE);
    this.save = data.save;
    this.saves = createBrowserSaveService();
    this.state = { ...DEFAULT_APARTMENT_STATE, ...(data.save.apartment ?? {}) };
    this.textures.get('apartment-furniture').setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.textures.get('apartment-floors').setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.registerMusicFrames();
    this.buildWorld();
    this.createPlayer();
    this.createBandmates();
    this.createHud();
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>;
    this.input.keyboard?.on('keydown-E', this.interact, this);
    this.input.keyboard?.on('keydown-ESC', this.exit, this);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointer, this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.resize, this);
    this.resize(this.scale.gameSize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this);
    this.persist();
    this.showMessage('Bem-vindo ao apartamento. Explore e interaja com os objetos.');
  }

  private registerMusicFrames(): void {
    const texture = this.textures.get('music-atlas');
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    const frames: Record<string, [number, number]> = {
      grand_piano: [0, 0], electric_guitar: [48, 0], drums: [96, 0],
      microphone: [0, 48], mixer: [48, 48], speaker: [96, 48]
    };
    for (const [key, [x, y]] of Object.entries(frames)) {
      if (!texture.has(key)) texture.add(key, 0, x, y, 48, 48);
    }
  }

  private placeMusicAsset(id: string, x: number, y: number, size = 32): void {
    this.add.image(x, y, 'music-atlas', id).setDisplaySize(size, size).setDepth(y + 20);
  }

  private buildWorld(): void {
    this.add.rectangle(0, 0, WORLD_WIDTH, WORLD_HEIGHT, 0x171b1d).setOrigin(0).setDepth(-10);
    this.paintRoom(1, 1, 10, 8, 0);
    this.paintRoom(11, 1, 9, 8, 8);
    this.paintRoom(20, 1, 9, 8, 4);
    this.paintRoom(1, 9, 28, 2, 0);
    this.paintRoom(1, 11, 8, 10, 0);
    this.paintRoom(9, 11, 8, 10, 16);
    this.paintRoom(17, 11, 6, 10, 12);
    this.paintRoom(23, 11, 6, 10, 4);
    this.drawWalls();
    this.addRoomLabel('SALA', 3, 1);
    this.addRoomLabel('COZINHA', 13, 1);
    this.addRoomLabel('ESPAÇO MUSICAL', 21, 1);
    this.addRoomLabel('QUARTO', 2, 11);
    this.addRoomLabel('QUARTO DOS INTEGRANTES', 9, 11);
    this.addRoomLabel('BANHEIRO', 18, 11);
    this.addRoomLabel('ESTÚDIO CASEIRO', 24, 11);
    this.placeFurniture();
    this.drawCustomFurniture();
    this.addHotspots();
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  private paintRoom(tx: number, ty: number, width: number, height: number, floorStart: number): void {
    for (let y = ty; y < ty + height; y++) for (let x = tx; x < tx + width; x++) {
      const frame = floorStart + ((x * 7 + y * 11) % 4);
      this.add.image(x * TILE + TILE / 2, y * TILE + TILE / 2, 'apartment-floors', frame).setDepth(-5);
    }
  }

  private drawWalls(): void {
    const g = this.add.graphics().setDepth(12);
    const wall = (x: number, y: number, w: number, h: number): void => {
      g.fillStyle(0x272b2d, 1); g.fillRect(x, y, w, h);
      g.fillStyle(0x55504a, 1); g.fillRect(x, y, w, 3);
      g.fillStyle(0x15191b, 1); g.fillRect(x, y + h - 2, w, 2);
      this.blocked.push(new Phaser.Geom.Rectangle(x, y, w, h));
    };
    wall(0, 0, WORLD_WIDTH, 12); wall(0, 0, 12, WORLD_HEIGHT);
    wall(WORLD_WIDTH - 12, 0, 12, WORLD_HEIGHT); wall(0, WORLD_HEIGHT - 12, WORLD_WIDTH, 12);
    wall(11 * TILE, 12, 6, 4 * TILE); wall(11 * TILE, 6 * TILE, 6, 3 * TILE);
    wall(20 * TILE, 12, 6, 4 * TILE); wall(20 * TILE, 6 * TILE, 6, 3 * TILE);
    wall(12, 11 * TILE, 3 * TILE, 6); wall(6 * TILE, 11 * TILE, 3 * TILE, 6);
    wall(9 * TILE, 11 * TILE, 6, 4 * TILE); wall(9 * TILE, 16 * TILE, 6, 5 * TILE);
    wall(17 * TILE, 11 * TILE, 6, 4 * TILE); wall(17 * TILE, 16 * TILE, 6, 5 * TILE);
    wall(23 * TILE, 11 * TILE, 6, 4 * TILE); wall(23 * TILE, 16 * TILE, 6, 5 * TILE);
    g.lineStyle(2, 0xb18b5e, .9);
    g.lineBetween(11 * TILE + 2, 5 * TILE, 11 * TILE + 2, 6 * TILE);
    g.lineBetween(20 * TILE + 2, 5 * TILE, 20 * TILE + 2, 6 * TILE);
    g.lineBetween(4 * TILE, 11 * TILE + 2, 5 * TILE, 11 * TILE + 2);
    g.lineBetween(12 * TILE, 11 * TILE + 2, 13 * TILE, 11 * TILE + 2);
    g.lineBetween(19 * TILE, 11 * TILE + 2, 20 * TILE, 11 * TILE + 2);
    g.lineBetween(25 * TILE, 11 * TILE + 2, 26 * TILE, 11 * TILE + 2);
  }

  private addRoomLabel(label: string, tx: number, ty: number): void {
    this.add.text(tx * TILE + 8, ty * TILE + 4, label, {
      fontFamily: 'monospace', fontSize: '6px', color: '#b6a58c', letterSpacing: 1
    }).setDepth(18).setAlpha(.72);
  }

  private placeFurniture(): void {
    this.place('sofa2_S', 2, 3); this.place('rug_S', 3, 5);
    this.place('armchair_S', 7, 5); this.place('side_table_S', 8, 5);
    this.place('plant_tall_S', 1, 2); this.place('lamp_floor_S', 9, 3);
    this.place('fridge_steel_S', 12, 2); this.place('stove_S', 15, 2);
    this.place('sink_double_S', 17, 2); this.place('table_sq_S', 13, 5);
    this.place('chair_S', 13, 4); this.place('plant_small_S', 19, 7);
    this.place('bookshelf_S', 7, 12); this.place('side_table_S', 6, 14);
    this.place('plant_small_S', 8, 19); this.place('table_rect_S', 13, 18);
    this.place('chair_S', 13, 17); this.place('toilet_S', 18, 13);
    this.place('washbasin_S', 21, 13); this.place('plant_small_S', 22, 19);
    this.place('bookshelf_S', 27, 12); this.place('lamp_floor_S', 27, 18);
  }

  private place(id: string, tx: number, ty: number): void {
    const frame = APARTMENT_FURNITURE_FRAMES[id];
    if (!frame) return;
    const texture = this.textures.get('apartment-furniture');
    if (!texture.has(id)) texture.add(id, 0, frame.x, frame.y, frame.w, frame.h);
    this.add.image(tx * TILE, (ty + frame.foot[1]) * TILE - frame.h - frame.elev, 'apartment-furniture', id)
      .setOrigin(0, 0).setDepth((ty + frame.foot[1]) * TILE);
    if (['sofa2_S', 'armchair_S', 'fridge_steel_S', 'stove_S', 'sink_double_S', 'table_sq_S', 'bookshelf_S', 'toilet_S', 'washbasin_S'].includes(id)) {
      this.blocked.push(new Phaser.Geom.Rectangle(tx * TILE + 2, ty * TILE + 3, frame.foot[0] * TILE - 4, frame.foot[1] * TILE - 4));
    }
  }

  private drawCustomFurniture(): void {
    const g = this.add.graphics().setDepth(26);
    this.drawBed(g, 2 * TILE, 14 * TILE, 0x536b83);
    this.drawBed(g, 10 * TILE, 14 * TILE, 0x8a655b);
    this.drawBed(g, 14 * TILE, 14 * TILE, 0x667b69);
    g.fillStyle(0x3b3430); g.fillRect(4 * TILE, 2 * TILE, 3 * TILE, 7);
    g.fillStyle(0x11191e); g.fillRect(4 * TILE + 3, 2 * TILE + 2, 3 * TILE - 6, 12);
    g.fillStyle(0x6f8790); g.fillRect(4 * TILE + 6, 2 * TILE + 5, 4, 2);
    g.fillStyle(0x6b5542); g.fillRect(4 * TILE - 2, 2 * TILE + 15, 3 * TILE + 4, 5);
    this.blocked.push(new Phaser.Geom.Rectangle(4 * TILE, 2 * TILE, 3 * TILE, 18));
    g.fillStyle(0x76553d); g.fillRect(7 * TILE, 16 * TILE, 2 * TILE, 3 * TILE);
    g.fillStyle(0xb18b5e); g.fillRect(7 * TILE + 3, 16 * TILE + 3, 2, 42);
    g.fillStyle(0x594638); g.fillRect(3 * TILE, 18 * TILE, 3 * TILE, 8);
    g.fillStyle(0x272d33); g.fillRect(3 * TILE + 4, 18 * TILE - 7, 2 * TILE - 8, 7);
    g.fillStyle(0x8fa5a2); g.fillRect(3 * TILE + 9, 18 * TILE - 5, 6, 3);
    this.blocked.push(new Phaser.Geom.Rectangle(7 * TILE, 16 * TILE, 2 * TILE, 3 * TILE));
    this.placeMusicAsset('grand_piano', 24 * TILE + 8, 14 * TILE + 4, 38);
    this.placeMusicAsset('electric_guitar', 27 * TILE + 4, 14 * TILE + 8, 32);
    this.placeMusicAsset('drums', 26 * TILE + 4, 18 * TILE + 2, 40);
    this.placeMusicAsset('microphone', 28 * TILE + 3, 14 * TILE + 6, 26);
    this.placeMusicAsset('mixer', 24 * TILE + 6, 19 * TILE + 2, 28);
    this.placeMusicAsset('speaker', 28 * TILE + 5, 19 * TILE + 2, 28);
    this.blocked.push(new Phaser.Geom.Rectangle(24 * TILE, 13 * TILE, 2 * TILE, 2 * TILE));
    this.blocked.push(new Phaser.Geom.Rectangle(26 * TILE, 14 * TILE, 2 * TILE, 2 * TILE));
    this.blocked.push(new Phaser.Geom.Rectangle(25 * TILE, 17 * TILE, 3 * TILE, 2 * TILE));
  }

  private drawBed(g: Phaser.GameObjects.Graphics, x: number, y: number, color: number): void {
    g.fillStyle(0x3d3029); g.fillRect(x, y, 42, 52);
    g.fillStyle(color); g.fillRect(x + 3, y + 4, 36, 44);
    g.fillStyle(0xd5c7ad); g.fillRect(x + 5, y + 6, 14, 11);
    g.fillStyle(0xede4d4); g.fillRect(x + 6, y + 7, 12, 8);
    g.fillStyle(0x3d3029); g.fillRect(x + 3, y + 47, 36, 4);
    this.blocked.push(new Phaser.Geom.Rectangle(x, y + 10, 42, 40));
  }

  private drawGuitar(g: Phaser.GameObjects.Graphics, x: number, y: number, color: number): void {
    g.fillStyle(color); g.fillEllipse(x + 10, y + 24, 15, 20);
    g.fillStyle(0x292b2b); g.fillEllipse(x + 10, y + 24, 7, 11);
    g.fillStyle(0x8b6541); g.fillRect(x + 8, y + 2, 4, 24);
    g.fillStyle(0xd8c5a2); g.fillRect(x + 9, y, 2, 25);
    g.fillStyle(0x3d3029); g.fillRect(x + 6, y, 8, 5);
  }

  private drawDrums(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
    g.fillStyle(0x9b604c); g.fillCircle(x + 14, y + 13, 11);
    g.fillStyle(0xd6c9b5); g.fillCircle(x + 14, y + 13, 7);
    g.fillStyle(0x647c85); g.fillCircle(x + 1, y + 3, 6);
    g.fillStyle(0x647c85); g.fillCircle(x + 28, y + 3, 6);
    g.fillStyle(0xb49b65); g.fillRect(x + 2, y + 24, 25, 2);
    g.lineStyle(1, 0xd7c7a8); g.lineBetween(x + 14, y + 2, x + 14, y + 25);
  }

  private createPlayer(): void {
    this.player = this.makePerson(5 * TILE, 9 * TILE, 0xb77c4c, 0x273d4b, 'VOCÊ');
  }

  private createBandmates(): void {
    const a = this.makePerson(8 * TILE, 8 * TILE, 0x8a6656, 0x596c62, 'INTEGRANTE');
    const b = this.makePerson(15 * TILE, 8 * TILE, 0x6b7888, 0x7a574c, 'INTEGRANTE');
    this.tweens.add({ targets: [a, b], y: '-=2', duration: 950, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.addHotspot('mate-a', 'Conversar com integrante', 8 * TILE, 8 * TILE + 8, () => this.chat());
    this.addHotspot('mate-b', 'Conversar com integrante', 15 * TILE, 8 * TILE + 8, () => this.chat());
  }

  private makePerson(x: number, y: number, skin: number, clothes: number, label: string): Phaser.GameObjects.Container {
    const parts: Phaser.GameObjects.GameObject[] = [
      this.add.rectangle(0, 7, 12, 12, clothes), this.add.rectangle(0, 17, 10, 5, 0x292522),
      this.add.rectangle(0, -2, 10, 10, skin), this.add.rectangle(-3, -6, 4, 3, 0x342a25),
      this.add.rectangle(3, -6, 4, 3, 0x342a25),
      this.add.text(0, 23, label, {
        fontFamily: 'monospace', fontSize: '5px', color: '#e8decc',
        backgroundColor: '#202629', padding: { x: 3, y: 2 }
      }).setOrigin(.5).setAlpha(.75)
    ];
    return this.add.container(x, y, parts).setDepth(y + 30);
  }

  private addHotspots(): void {
    this.addHotspot('sofa', 'Descansar no sofá', 5 * TILE, 5 * TILE, () => this.relax());
    this.addHotspot('tv', 'Assistir televisão', 7 * TILE + 8, 3 * TILE, () => this.watchTv());
    this.addHotspot('fridge', 'Abrir geladeira', 12 * TILE + 8, 4 * TILE, () => this.snack());
    this.addHotspot('stove', 'Preparar uma refeição', 15 * TILE + 8, 4 * TILE, () => this.cook());
    this.addHotspot('bed', 'Dormir e começar outro dia', 5 * TILE + 8, 16 * TILE, () => this.sleep());
    this.addHotspot('wardrobe', 'Consultar guarda-roupa', 6 * TILE + 8, 17 * TILE, () => this.showMessage('O guarda-roupa será conectado à personalização de roupas da carreira.'));
    this.addHotspot('piano', 'Compor ao piano', 24 * TILE + 8, 15 * TILE + 8, () => this.compose());
    this.addHotspot('guitar', 'Praticar guitarra', 27 * TILE + 8, 15 * TILE + 8, () => this.practice());
    this.addHotspot('drums', 'Ensaiar na bateria', 26 * TILE + 8, 19 * TILE + 8, () => this.jam());
    this.addHotspot('microphone', 'Gravar uma demo', 28 * TILE + 8, 15 * TILE + 8, () => this.recordDemo());
    this.addHotspot('mixer', 'Mixar uma gravação', 24 * TILE + 8, 20 * TILE - 4, () => this.mixTrack());
    this.addHotspot('bathroom', 'Usar o banheiro', 20 * TILE, 16 * TILE, () => this.refresh());
    this.addHotspot('desk', 'Planejar a carreira', 4 * TILE, 18 * TILE, () => this.showMessage('Agenda e planejamento serão aprofundados no sistema de carreira.'));
  }

  private addHotspot(id: string, label: string, x: number, y: number, action: () => void): void {
    this.hotspots.push({ id, label, x, y, action });
    const marker = this.add.circle(x, y, 7, 0xd5a36d, .12).setStrokeStyle(1, 0xe0b47c, .45).setDepth(45);
    marker.setInteractive({ useHandCursor: true });
    marker.on('pointerdown', () => {
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, x, y) < 54) action();
      else this.destination = new Phaser.Math.Vector2(x, y);
    });
  }

  private createHud(): void {
    this.add.rectangle(12, 12, 225, 66, 0x14191c, .92).setOrigin(0).setScrollFactor(0).setDepth(1000).setStrokeStyle(1, 0x6e6250, .8);
    this.add.text(22, 19, 'APARTAMENTO DA BANDA', {
      fontFamily: 'monospace', fontSize: '9px', color: '#e2b27a', fontStyle: 'bold'
    }).setScrollFactor(0).setDepth(1001);
    this.clock = this.add.text(22, 36, '', { fontFamily: 'monospace', fontSize: '8px', color: '#d7d0c4' }).setScrollFactor(0).setDepth(1001);
    this.status = this.add.text(22, 53, '', { fontFamily: 'monospace', fontSize: '6px', color: '#aeb7b0' }).setScrollFactor(0).setDepth(1001);
    this.exitLabel = this.add.text(this.scale.width - 16, 18, 'SAIR  [ESC]', {
      fontFamily: 'monospace', fontSize: '9px', color: '#f0d8ba',
      backgroundColor: '#242a2d', padding: { x: 10, y: 8 }
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(1001).setInteractive({ useHandCursor: true });
    this.exitLabel.on('pointerdown', this.exit, this);
    this.prompt = this.add.text(this.scale.width / 2, this.scale.height - 48, '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#f4e7d3',
      backgroundColor: '#1a2023', padding: { x: 12, y: 8 }
    }).setOrigin(.5).setScrollFactor(0).setDepth(1002);
    this.message = this.add.text(this.scale.width / 2, this.scale.height - 90, '', {
      fontFamily: 'monospace', fontSize: '9px', color: '#e8c18e',
      backgroundColor: '#1a2023', padding: { x: 10, y: 7 }, align: 'center',
      wordWrap: { width: Math.min(420, this.scale.width - 40) }
    }).setOrigin(.5).setScrollFactor(0).setDepth(1002);
    this.add.text(16, this.scale.height - 18, 'WASD / SETAS: MOVER  •  E: INTERAGIR  •  TOQUE: ANDAR', {
      fontFamily: 'monospace', fontSize: '7px', color: '#c6b9a5'
    }).setScrollFactor(0).setDepth(1001);
    this.refreshHud();
  }

  private resize(size: Phaser.Structs.Size): void {
    if (!this.prompt || !this.clock) return;
    this.cameras.main.setZoom(Math.max(.72, Math.min(1.75, Math.min(size.width / WORLD_WIDTH, size.height / WORLD_HEIGHT))));
    this.cameras.main.centerOn(WORLD_WIDTH / 2, WORLD_HEIGHT / 2);
    this.prompt.setPosition(size.width / 2, size.height - 48);
    this.message.setPosition(size.width / 2, size.height - 90);
    this.exitLabel.setPosition(size.width - 16, 18);
  }

  update(_time: number, delta: number): void {
    if (!this.player || !this.keys) return;
    const speed = 105 * (delta / 1000);
    let dx = 0; let dy = 0;
    if (this.keys.A.isDown || this.keys.LEFT.isDown) dx -= speed;
    if (this.keys.D.isDown || this.keys.RIGHT.isDown) dx += speed;
    if (this.keys.W.isDown || this.keys.UP.isDown) dy -= speed;
    if (this.keys.S.isDown || this.keys.DOWN.isDown) dy += speed;
    if (dx || dy) {
      this.destination = null;
      const length = Math.hypot(dx, dy) || 1;
      this.movePlayer(dx / length * speed, dy / length * speed);
    } else if (this.destination) {
      const vx = this.destination.x - this.player.x; const vy = this.destination.y - this.player.y;
      const distance = Math.hypot(vx, vy);
      if (distance < 3) this.destination = null;
      else this.movePlayer(vx / distance * Math.min(speed, distance), vy / distance * Math.min(speed, distance));
    }
    this.player.setDepth(this.player.y + 30);
    const nearest = this.hotspots.map((spot) => ({
      spot, distance: Phaser.Math.Distance.Between(this.player.x, this.player.y, spot.x, spot.y)
    })).sort((a, b) => a.distance - b.distance)[0];
    if (nearest && nearest.distance < 42) this.prompt.setText('E  •  ' + nearest.spot.label).setVisible(true);
    else this.prompt.setText('Toque em um ponto ou caminhe até um objeto.').setVisible(true);
  }

  private movePlayer(dx: number, dy: number): void {
    const nextX = this.player.x + dx; const nextY = this.player.y + dy;
    if (this.canOccupy(nextX, this.player.y)) this.player.x = nextX;
    if (this.canOccupy(this.player.x, nextY)) this.player.y = nextY;
  }

  private canOccupy(x: number, y: number): boolean {
    const body = new Phaser.Geom.Rectangle(x - 5, y - 4, 10, 19);
    return x > 18 && x < WORLD_WIDTH - 18 && y > 20 && y < WORLD_HEIGHT - 18
      && !this.blocked.some((rect) => Phaser.Geom.Intersects.RectangleToRectangle(body, rect));
  }

  private handlePointer(pointer: Phaser.Input.Pointer): void {
    const world = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const nearest = this.hotspots.map((spot) => ({
      spot, distance: Phaser.Math.Distance.Between(world.x, world.y, spot.x, spot.y)
    })).sort((a, b) => a.distance - b.distance)[0];
    if (nearest && nearest.distance < 22) {
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, nearest.spot.x, nearest.spot.y) < 54) nearest.spot.action();
      else this.destination = new Phaser.Math.Vector2(nearest.spot.x, nearest.spot.y);
      return;
    }
    this.destination = new Phaser.Math.Vector2(world.x, world.y);
  }

  private interact(): void {
    const nearest = this.hotspots.map((spot) => ({
      spot, distance: Phaser.Math.Distance.Between(this.player.x, this.player.y, spot.x, spot.y)
    })).sort((a, b) => a.distance - b.distance)[0];
    if (nearest && nearest.distance < 42) nearest.spot.action();
    else this.showMessage('Aproxime-se de um objeto ou integrante para interagir.');
  }

  private changeTime(minutes: number): void {
    const total = this.state.clockMinutes + minutes;
    if (total >= 1440) this.save.day += Math.floor(total / 1440);
    this.state.clockMinutes = total % 1440;
    this.state.hunger = clamp(this.state.hunger - Math.floor(minutes / 50));
    this.state.energy = clamp(this.state.energy - Math.floor(minutes / 100));
  }
  private relax(): void {
    this.changeTime(25); this.state.energy = clamp(this.state.energy + 8); this.state.mood = clamp(this.state.mood + 7);
    this.finishAction('Você descansou um pouco na sala.');
  }
  private watchTv(): void {
    this.changeTime(30); this.state.energy = clamp(this.state.energy - 3); this.state.mood = clamp(this.state.mood + 10);
    this.finishAction('Uma pausa diante da televisão melhorou seu humor.');
  }
  private snack(): void {
    if (this.state.fridgeStock <= 0) { this.showMessage('A geladeira está vazia. É hora de fazer compras.'); return; }
    this.changeTime(10); this.state.fridgeStock -= 1; this.state.hunger = clamp(this.state.hunger + 24);
    this.finishAction('Você pegou algo para comer na geladeira.');
  }
  private cook(): void {
    if (this.state.fridgeStock <= 0) { this.showMessage('Faltam ingredientes. A geladeira está vazia.'); return; }
    this.changeTime(35); this.state.fridgeStock -= 1; this.state.hunger = clamp(this.state.hunger + 48);
    this.state.mood = clamp(this.state.mood + 5); this.finishAction('Refeição preparada. Você recuperou parte da energia.');
  }
  private sleep(): void {
    this.state.clockMinutes = 8 * 60; this.state.hunger = clamp(this.state.hunger - 20);
    this.state.energy = 100; this.state.mood = clamp(this.state.mood + 5); this.save.day += 1;
    this.finishAction('Você dormiu. Um novo dia começa no apartamento.');
  }
  private practice(): void {
    this.changeTime(45); this.state.energy = clamp(this.state.energy - 8);
    this.state.mood = clamp(this.state.mood + 6); this.state.practiceSessions += 1;
    this.finishAction('Sessão de prática concluída. Seu domínio musical está em construção.');
  }
  private compose(): void {
    this.changeTime(35); this.state.energy = clamp(this.state.energy - 6);
    this.state.mood = clamp(this.state.mood + 8); this.state.practiceSessions += 1;
    this.finishAction('Você trabalhou em uma nova ideia musical ao piano.');
  }
  private recordDemo(): void {
    this.changeTime(30); this.state.energy = clamp(this.state.energy - 8);
    this.state.mood = clamp(this.state.mood + 4); this.state.bandChemistry = clamp(this.state.bandChemistry + 2);
    this.finishAction('Demo gravada. A banda já tem material para avaliar.');
  }
  private mixTrack(): void {
    this.changeTime(25); this.state.energy = clamp(this.state.energy - 4);
    this.state.mood = clamp(this.state.mood + 5);
    this.finishAction('Mixagem concluída. A gravação ganhou uma primeira versão.');
  }
  private jam(): void {
    this.changeTime(50); this.state.energy = clamp(this.state.energy - 10);
    this.state.mood = clamp(this.state.mood + 9); this.state.bandChemistry = clamp(this.state.bandChemistry + 4);
    this.finishAction('Ensaio realizado. A sintonia da banda melhorou.');
  }
  private chat(): void {
    this.changeTime(12); this.state.mood = clamp(this.state.mood + 5);
    this.state.bandChemistry = clamp(this.state.bandChemistry + 3);
    this.finishAction('A conversa fortaleceu a convivência entre vocês.');
  }
  private refresh(): void {
    this.changeTime(15); this.state.mood = clamp(this.state.mood + 3);
    this.finishAction('Você tirou alguns minutos para se cuidar.');
  }
  private finishAction(message: string): void { this.persist(); this.refreshHud(); this.showMessage(message); }
  private persist(): void {
    try { this.save.apartment = { ...this.state }; this.save = this.saves.updateCareer(this.save); }
    catch (error) { this.showMessage(error instanceof Error ? error.message : 'Não foi possível salvar o apartamento.'); }
  }
  private refreshHud(): void {
    const hh = String(Math.floor(this.state.clockMinutes / 60)).padStart(2, '0');
    const mm = String(this.state.clockMinutes % 60).padStart(2, '0');
    this.clock.setText('DIA ' + String(this.save.day).padStart(2, '0') + '  ·  ' + hh + ':' + mm);
    this.status.setText('ENERGIA ' + this.state.energy + '  FOME ' + this.state.hunger + '  HUMOR ' + this.state.mood + '\\nSINTONIA ' + this.state.bandChemistry + '  GELADEIRA ' + this.state.fridgeStock);
  }
  private showMessage(message: string): void {
    if (!this.message) return;
    this.message.setText(message).setVisible(true); this.lastMessageAt = this.time.now;
    this.time.delayedCall(3600, () => {
      if (this.message && this.time.now - this.lastMessageAt >= 3500) this.message.setVisible(false);
    });
  }
  private exit(): void { this.persist(); this.game.events.emit(GAME_EVENTS.APARTMENT_EXIT); }
  private shutdown(): void {
    this.input.keyboard?.off('keydown-E', this.interact, this);
    this.input.keyboard?.off('keydown-ESC', this.exit, this);
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointer, this);
    this.scale.off(Phaser.Scale.Events.RESIZE, this.resize, this);
  }
}