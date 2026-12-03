import Phaser from 'phaser';

/**
 * Procedural title-screen atmosphere.
 * All visuals are generated at runtime; no third-party artwork is bundled.
 */
export class AtmosphereScene extends Phaser.Scene {
  private artwork?: Phaser.GameObjects.Graphics;
  private resizeHandler?: () => void;

  constructor() {
    super({ key: 'AtmosphereScene' });
  }

  create(): void {
    this.artwork = this.add.graphics();
    this.drawAtmosphere();
    this.resizeHandler = () => this.drawAtmosphere();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.resizeHandler);
  }

  shutdown(): void {
    if (this.resizeHandler) {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.resizeHandler);
    }
  }

  private drawAtmosphere(): void {
    if (!this.artwork) return;

    const graphics = this.artwork;
    const width = Math.max(1, this.scale.width);
    const height = Math.max(1, this.scale.height);
    graphics.clear();

    // Distant stage glow.
    graphics.fillStyle(0x7b4b2a, 0.11);
    graphics.fillCircle(width * 0.76, height * 0.39, Math.min(width, height) * 0.36);
    graphics.fillStyle(0x3d5960, 0.10);
    graphics.fillCircle(width * 0.18, height * 0.72, Math.min(width, height) * 0.30);

    // Horizon and layered city silhouettes.
    graphics.fillStyle(0x171b20, 0.72);
    graphics.fillRect(0, height * 0.76, width, height * 0.24);
    this.drawBuildingLine(graphics, width, height, height * 0.79, 0x1c2228, 0.78, 1);
    this.drawBuildingLine(graphics, width, height, height * 0.85, 0x151a20, 0.92, 2);

    // A subtle amber stage beam.
    graphics.lineStyle(1, 0xc58b55, 0.13);
    graphics.lineBetween(width * 0.73, height * 0.10, width * 0.57, height * 0.80);
    graphics.lineBetween(width * 0.78, height * 0.10, width * 0.91, height * 0.80);

    // Small distant lights, deterministic so resize does not flicker.
    for (let i = 0; i < 42; i += 1) {
      const x = ((i * 137.5) % 997) / 997 * width;
      const y = height * (0.18 + ((i * 53) % 59) / 100);
      const alpha = 0.12 + ((i * 17) % 35) / 100;
      graphics.fillStyle(i % 5 === 0 ? 0xd59a62 : 0x9ba8a8, alpha);
      graphics.fillCircle(x, y, i % 7 === 0 ? 2 : 1);
    }

    // Thin floor lines suggest a venue without competing with the UI.
    graphics.lineStyle(1, 0xc58b55, 0.07);
    for (let i = 0; i < 7; i += 1) {
      const y = height * (0.86 + i * 0.022);
      graphics.lineBetween(0, y, width, y);
    }
  }

  private drawBuildingLine(
    graphics: Phaser.GameObjects.Graphics,
    width: number,
    height: number,
    baseline: number,
    color: number,
    alpha: number,
    offset: number
  ): void {
    graphics.fillStyle(color, alpha);
    let x = -12;
    let index = 0;

    while (x < width + 20) {
      const buildingWidth = 28 + ((index * 19 + offset * 11) % 54);
      const buildingHeight = height * (0.035 + ((index * 23 + offset * 7) % 17) / 100);
      graphics.fillRect(x, baseline - buildingHeight, buildingWidth, buildingHeight);
      if (index % 3 === 0) {
        graphics.fillStyle(0xc58b55, 0.16);
        graphics.fillRect(x + 7, baseline - buildingHeight + 10, 2, 3);
        graphics.fillStyle(color, alpha);
      }
      x += buildingWidth + 5;
      index += 1;
    }
  }
}