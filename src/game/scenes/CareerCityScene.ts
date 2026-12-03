import Phaser from 'phaser';

/**
 * Phaser-rendered city backdrop for the career area selector.
 * The DOM POI controls intentionally remain fixed above this scene so their
 * positions stay aligned with the map while the selector is in use.
 */
export class CareerCityScene extends Phaser.Scene {
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private player?: Phaser.GameObjects.Container;
  private playerHalo?: Phaser.GameObjects.Arc;

  constructor() { super({ key: 'CareerCityScene' }); }

  preload(): void {
    this.load.tilemapTiledJSON('career-city', '/maps/career-city.json');
    this.load.spritesheet('city-atlas', '/assets/city/kenney/rpg-urban-pack/Tilemap/tilemap_packed.png', {
      frameWidth: 16,
      frameHeight: 16
    });
  }

  create(): void {
    const map = this.make.tilemap({ key: 'career-city' });
    const tileset = map.addTilesetImage('RPG Urban Pack', 'city-atlas', 16, 16, 0, 0);
    if (!tileset) throw new Error('Não foi possível associar o atlas Kenney ao mapa da carreira.');

    // The Tiled ground layer is intentionally empty until the final tile IDs
    // are art-directed; the city backdrop below is currently rendered in vector.
    map.createLayer('ground', tileset, 0, 0);
    this.drawCityLayout(map.widthInPixels, map.heightInPixels);

    const markerX = map.widthInPixels * 0.18;
    const markerY = map.heightInPixels * 0.68;
    this.playerHalo = this.add.circle(0, 0, 15, 0xe0aa75, 0.16);
    const marker = this.add.circle(0, 0, 7, 0xf0bd86, 1)
      .setStrokeStyle(2, 0x25221e, 1);
    const markerCore = this.add.circle(0, 0, 2, 0xffead0, 1);
    this.player = this.add.container(markerX, markerY, [this.playerHalo, marker, markerCore]).setDepth(20);

    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.centerOn(map.widthInPixels / 2, map.heightInPixels / 2);
    this.fitCamera(map.widthInPixels, map.heightInPixels);

    this.cursors = this.input.keyboard?.createCursorKeys();
    if (this.input.keyboard) {
      this.wasd = this.input.keyboard.addKeys('W,A,S,D') as Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
    }
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this);
  }

  shutdown(): void {
    this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize);
  }

  update(_time: number, delta: number): void {
    if (!this.player || !this.cursors) return;
    const speed = Math.min(delta, 40) * 0.12;
    const left = this.cursors.left.isDown || !!this.wasd?.A.isDown;
    const right = this.cursors.right.isDown || !!this.wasd?.D.isDown;
    const up = this.cursors.up.isDown || !!this.wasd?.W.isDown;
    const down = this.cursors.down.isDown || !!this.wasd?.S.isDown;
    this.player.x = Phaser.Math.Clamp(this.player.x + (Number(right) - Number(left)) * speed, 12, 1012);
    this.player.y = Phaser.Math.Clamp(this.player.y + (Number(down) - Number(up)) * speed, 12, 628);
    if (this.playerHalo) this.playerHalo.setAlpha(0.12 + Math.sin(_time * 0.003) * 0.035);
  }

  private readonly handleResize = (): void => {
    this.fitCamera(1024, 640);
  };

  private fitCamera(worldWidth: number, worldHeight: number): void {
    const padding = this.scale.width < 600 ? 12 : 20;
    const fitX = (this.scale.width - padding * 2) / worldWidth;
    const fitY = (this.scale.height - padding * 2) / worldHeight;
    this.cameras.main.setZoom(Math.max(0.25, Math.min(fitX, fitY)));
    this.cameras.main.centerOn(worldWidth / 2, worldHeight / 2);
  }

  private drawCityLayout(width: number, height: number): void {
    const g = this.add.graphics();
    g.fillStyle(0x26302d, 1).fillRect(0, 0, width, height);

    // Quiet neighborhood parcels and green spaces establish hierarchy without
    // the previous full-screen grid competing with the POI labels.
    g.fillStyle(0x3d5844, 1);
    g.fillPoints([
      new Phaser.Math.Vector2(35, 55), new Phaser.Math.Vector2(195, 42),
      new Phaser.Math.Vector2(245, 125), new Phaser.Math.Vector2(195, 205),
      new Phaser.Math.Vector2(65, 190)
    ], true);
    g.fillPoints([
      new Phaser.Math.Vector2(690, 410), new Phaser.Math.Vector2(850, 392),
      new Phaser.Math.Vector2(945, 492), new Phaser.Math.Vector2(820, 575),
      new Phaser.Math.Vector2(690, 525)
    ], true);
    g.fillStyle(0x587b83, 1);
    g.fillPoints([
      new Phaser.Math.Vector2(430, -8), new Phaser.Math.Vector2(515, -8),
      new Phaser.Math.Vector2(660, 648), new Phaser.Math.Vector2(570, 648)
    ], true);
    g.lineStyle(3, 0x8baeb0, 0.45);
    g.lineBetween(430, 0, 570, 640);
    g.lineBetween(515, 0, 660, 640);

    const blocks = [
      [55, 260, 150, 225, 205, 270, 165, 340, 75, 355],
      [230, 75, 325, 55, 365, 120, 315, 180, 245, 155],
      [310, 410, 390, 370, 455, 420, 425, 495, 330, 490],
      [480, 55, 580, 35, 625, 105, 570, 165, 490, 145],
      [700, 75, 790, 55, 845, 125, 810, 190, 710, 175],
      [805, 265, 910, 245, 950, 320, 890, 375, 800, 350],
      [530, 465, 625, 435, 675, 495, 635, 555, 545, 545]
    ];
    for (const block of blocks) {
      const points: Phaser.Math.Vector2[] = [];
      for (let i = 0; i < block.length; i += 2) points.push(new Phaser.Math.Vector2(block[i], block[i + 1]));
      g.fillStyle(0x6b6252, 0.24).fillPoints(points, true);
      g.lineStyle(2, 0xb9a98a, 0.32).strokePoints(points, true);
    }

    const roads = [
      [40,470,180,430,300,370,410,300,560,360,690,300,850,190,970,220],
      [110,120,230,210,410,300,510,470,720,500,900,450],
      [280,40,340,160,410,300,620,210,820,280,950,380],
      [40,540,230,500,410,470,560,360,700,390,970,520]
    ];
    // Dark road shoulders first, then a lighter asphalt center and restrained
    // center markings. This removes the old thin-line appearance.
    for (const road of roads) {
      for (let i = 0; i < road.length - 2; i += 2) {
        g.lineStyle(34, 0x1b2423, 0.96);
        g.lineBetween(road[i], road[i + 1], road[i + 2], road[i + 3]);
        g.lineStyle(27, 0x77776b, 1);
        g.lineBetween(road[i], road[i + 1], road[i + 2], road[i + 3]);
        g.lineStyle(1, 0xc9bea5, 0.28);
        g.lineBetween(road[i], road[i + 1], road[i + 2], road[i + 3]);
      }
    }
    // Small road markings are deliberately sparse to preserve readability.
    g.lineStyle(2, 0xe0d2ad, 0.42);
    for (const [x, y] of [[300,370],[410,300],[560,360],[690,300],[720,500]]) {
      g.lineBetween(x - 7, y, x + 7, y);
    }

    this.drawTrees(g, [[78,95],[145,155],[215,100],[735,455],[805,515],[880,470],[600,85],[650,120],[350,520],[400,535]]);
    this.drawBuildings(g, [
      [82,275,54,38],[255,95,56,42],[345,430,48,35],
      [510,75,56,42],[730,95,60,45],[830,285,64,44],[565,480,56,40]
    ]);
  }

  private drawTrees(g: Phaser.GameObjects.Graphics, trees: number[][]): void {
    for (const [x, y] of trees) {
      g.fillStyle(0x17211d, 0.45).fillEllipse(x + 2, y + 8, 22, 9);
      g.fillStyle(0x715a3c, 1).fillRect(x - 2, y - 1, 4, 11);
      g.fillStyle(0x4e704b, 1).fillCircle(x, y - 5, 9);
      g.fillStyle(0x78916a, 0.85).fillCircle(x - 3, y - 8, 5);
      g.fillStyle(0x344f3a, 0.95).fillCircle(x + 4, y - 3, 5);
    }
  }

  private drawBuildings(g: Phaser.GameObjects.Graphics, buildings: number[][]): void {
    for (const [x, y, width, height] of buildings) {
      g.fillStyle(0x171e1d, 0.55).fillRect(x + 3, y + 4, width, height);
      g.fillStyle(0x9a8b70, 1).fillRect(x, y, width, height);
      g.fillStyle(0x625e52, 1).fillRect(x + 4, y + 4, width - 8, height - 8);
      g.lineStyle(1, 0xd2c2a0, 0.55).strokeRect(x, y, width, height);
      g.fillStyle(0xbaa77f, 0.85).fillRect(x + 8, y + 8, width - 16, 3);
      g.fillStyle(0x343c39, 1).fillRect(x + 8, y + 17, 8, 7);
      g.fillStyle(0x343c39, 1).fillRect(x + width - 16, y + 17, 8, 7);
    }
  }
}
