import Phaser from 'phaser';

/** Phaser-rendered orthogonal city map used by the career area selector. */
export class CareerCityScene extends Phaser.Scene {
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private player?: Phaser.GameObjects.Arc;
  private dragging = false;
  private dragX = 0;
  private dragY = 0;

  constructor() { super({ key: 'CareerCityScene' }); }

  preload(): void {
    this.load.tilemapTiledJSON('career-city', '/maps/career-city.json');
    this.load.spritesheet('city-atlas', '/assets/city/kenney/rpg-urban-pack/Tilemap/tilemap_packed.png', { frameWidth: 16, frameHeight: 16 });
  }

  create(): void {
    const map = this.make.tilemap({ key: 'career-city' });
    const tileset = map.addTilesetImage('RPG Urban Pack', 'city-atlas', 16, 16, 0, 0);
    if (!tileset) throw new Error('Não foi possível associar o atlas Kenney ao mapa da carreira.');
    map.createLayer('ground', tileset, 0, 0);
    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.setZoom(this.scale.width < 640 ? 0.72 : 0.9);
    this.drawCityLayout(map.widthInPixels, map.heightInPixels);
    this.player = this.add.circle(map.widthInPixels * 0.18, map.heightInPixels * 0.68, 7, 0xe0aa75, 1)
      .setStrokeStyle(2, 0x17191b, 1).setDepth(20);
    this.add.circle(this.player.x, this.player.y, 13, 0xe0aa75, 0.15).setDepth(19);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cursors = this.input.keyboard?.createCursorKeys();
    if (this.input.keyboard) this.wasd = this.input.keyboard.addKeys('W,A,S,D') as Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;

    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _objects: Phaser.GameObjects.GameObject[], _dx: number, dy: number) => {
      this.cameras.main.setZoom(Phaser.Math.Clamp(this.cameras.main.zoom - dy * 0.001, 0.55, 1.65));
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.dragging = true; this.dragX = pointer.x; this.dragY = pointer.y;
    });
    this.input.on('pointerup', () => { this.dragging = false; });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.dragging || !pointer.isDown) return;
      const camera = this.cameras.main;
      camera.stopFollow();
      camera.scrollX -= (pointer.x - this.dragX) / camera.zoom;
      camera.scrollY -= (pointer.y - this.dragY) / camera.zoom;
      this.dragX = pointer.x; this.dragY = pointer.y;
    });
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize);
  }

  shutdown(): void { this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize); }

  update(_time: number, delta: number): void {
    if (!this.player || !this.cursors) return;
    const speed = Math.min(delta, 40) * 0.12;
    const left = this.cursors.left.isDown || !!this.wasd?.A.isDown;
    const right = this.cursors.right.isDown || !!this.wasd?.D.isDown;
    const up = this.cursors.up.isDown || !!this.wasd?.W.isDown;
    const down = this.cursors.down.isDown || !!this.wasd?.S.isDown;
    this.player.x = Phaser.Math.Clamp(this.player.x + (Number(right) - Number(left)) * speed, 8, 1016);
    this.player.y = Phaser.Math.Clamp(this.player.y + (Number(down) - Number(up)) * speed, 8, 632);
  }

  private readonly handleResize = (): void => {
    this.cameras.main.setZoom(this.scale.width < 640 ? 0.72 : 0.9);
  };

  private drawCityLayout(width: number, height: number): void {
    const g = this.add.graphics().setDepth(-2);
    g.fillStyle(0x27312e, 1).fillRect(0, 0, width, height);
    g.fillStyle(0x52694c, 0.75);
    g.fillRoundedRect(35, 55, 185, 135, 18);
    g.fillRoundedRect(690, 405, 245, 160, 20);
    g.fillStyle(0x557d86, 0.85);
    g.fillPoints([new Phaser.Math.Vector2(430, -20), new Phaser.Math.Vector2(520, -20), new Phaser.Math.Vector2(660, 660), new Phaser.Math.Vector2(565, 660)], true);
    g.lineStyle(30, 0x8a877b, 1);
    const roads = [[40,470,180,430,300,370,410,300,560,360,690,300,850,190,970,220],[110,120,230,210,410,300,510,470,720,500,900,450],[280,40,340,160,410,300,620,210,820,280,950,380],[40,540,230,500,410,470,560,360,700,390,970,520]];
    for (const road of roads) for (let i=0;i<road.length-2;i+=2) g.lineBetween(road[i],road[i+1],road[i+2],road[i+3]);
    g.lineStyle(2, 0xd5c6a6, 0.55);
    for (const road of roads) for (let i=0;i<road.length-2;i+=2) g.lineBetween(road[i],road[i+1],road[i+2],road[i+3]);
    g.fillStyle(0xb5a88c, 0.13);
    [[55,260,150,225,205,270,165,340,75,355],[230,75,325,55,365,120,315,180,245,155],[310,410,390,370,455,420,425,495,330,490],[480,55,580,35,625,105,570,165,490,145],[700,75,790,55,845,125,810,190,710,175],[805,265,910,245,950,320,890,375,800,350]].forEach(poly=>g.fillPoints(poly.reduce((a,v,i,arr)=>i%2===0&&i+1<arr.length?(a.push(new Phaser.Math.Vector2(v,arr[i+1])),a):a,[] as Phaser.Math.Vector2[]),true));
    g.lineStyle(1, 0xc8b99c, 0.25);
    for (let x=0;x<=width;x+=32) g.lineBetween(x,0,x,height);
    for (let y=0;y<=height;y+=32) g.lineBetween(0,y,width,y);
    // Kenney atlas tree frames add recognizable pixel-art landmarks to the schematic city.
    [ [90,115],[155,145],[755,455],[830,500],[600,100],[650,130],[360,520],[400,540] ].forEach(([x,y]) => {
      this.add.image(x,y,'city-atlas',234).setOrigin(0.5,0.8).setScale(2.2).setDepth(3);
    });
  }
}
