import Phaser from 'phaser';
import { GAME_EVENTS } from './SceneKeys';

type DustMote = { sprite: Phaser.GameObjects.Arc; index: number };

/** Procedural venue atmosphere for the title and career shell. */
export class AtmosphereScene extends Phaser.Scene {
  private artwork?: Phaser.GameObjects.Graphics;
  private beams?: Phaser.GameObjects.Graphics;
  private dust: DustMote[] = [];
  private resizeHandler?: () => void;
  private motionPreferenceHandler?: (event: Event) => void;
  private reducedMotion = false;

  constructor() {
    super({ key: 'AtmosphereScene' });
  }

  create(): void {
    this.reducedMotion = document.documentElement.classList.contains('reduced-motion')
      || (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    this.motionPreferenceHandler = (event: Event) => {
      const preference = event as CustomEvent<boolean>;
      this.setReducedMotion(preference.detail === true);
    };
    window.addEventListener(GAME_EVENTS.MOTION_PREFERENCE_CHANGED, this.motionPreferenceHandler);
    this.artwork = this.add.graphics().setDepth(-10);
    this.beams = this.add.graphics().setDepth(-9);
    this.drawAtmosphere();
    this.createDust();
    this.resizeHandler = () => {
      this.drawAtmosphere();
      this.repositionDust();
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, this.resizeHandler);
  }

  shutdown(): void {
    if (this.resizeHandler) this.scale.off(Phaser.Scale.Events.RESIZE, this.resizeHandler);
    if (this.beams) this.tweens.killTweensOf(this.beams);
    this.dust.forEach(({ sprite }) => { this.tweens.killTweensOf(sprite); sprite.destroy(); });
    this.dust = [];
  }

  private drawAtmosphere(): void {
    if (!this.artwork || !this.beams) return;
    const g = this.artwork;
    const width = Math.max(1, this.scale.width);
    const height = Math.max(1, this.scale.height);
    const min = Math.min(width, height);
    g.clear();

    // Deep venue haze and a low, warm stage glow.
    g.fillStyle(0x8b4e2e, 0.12);
    g.fillCircle(width * 0.74, height * 0.40, min * 0.43);
    g.fillStyle(0x3d5960, 0.10);
    g.fillCircle(width * 0.16, height * 0.72, min * 0.34);

    // Overhead lighting truss.
    g.fillStyle(0x090c10, 0.7);
    g.fillRect(width * 0.04, height * 0.075, width * 0.92, Math.max(3, height * 0.008));
    g.lineStyle(1, 0xb2a18a, 0.16);
    g.lineBetween(width * 0.08, height * 0.08, width * 0.08, height * 0.13);
    g.lineBetween(width * 0.92, height * 0.08, width * 0.92, height * 0.13);
    for (let i = 0; i < 7; i += 1) {
      const x = width * (0.12 + i * 0.127);
      g.fillStyle(i % 3 === 0 ? 0xd59a62 : 0xa9b8ba, 0.8);
      g.fillCircle(x, height * 0.09, Math.max(2, min * 0.004));
    }

    // Layered venue silhouettes and distant audience line.
    g.fillStyle(0x11161c, 0.78);
    g.fillRect(0, height * 0.76, width, height * 0.24);
    this.drawVenueBackdrop(g, width, height);
    g.fillStyle(0x090c10, 0.86);
    for (let i = 0; i < Math.ceil(width / 20); i += 1) {
      const x = i * 20 + ((i * 17) % 9);
      const radius = 3 + ((i * 7) % 4);
      g.fillCircle(x, height * (0.79 + ((i * 13) % 5) * 0.012), radius);
    }

    // Stage deck perspective.
    g.fillStyle(0x17191c, 0.45);
    g.fillPoints([
      new Phaser.Math.Vector2(width * 0.28, height),
      new Phaser.Math.Vector2(width * 0.72, height),
      new Phaser.Math.Vector2(width * 0.57, height * 0.78),
      new Phaser.Math.Vector2(width * 0.43, height * 0.78)
    ], true);
    g.lineStyle(1, 0xc58b55, 0.09);
    for (let i = 0; i < 7; i += 1) {
      const y = height * (0.86 + i * 0.022);
      g.lineBetween(0, y, width, y);
    }

    // Animated spotlights are drawn on a separate layer.
    const beams = this.beams;
    beams.clear();
    beams.fillStyle(0xd49a65, 0.085);
    beams.fillPoints([
      new Phaser.Math.Vector2(width * 0.19, height * 0.10),
      new Phaser.Math.Vector2(width * 0.25, height * 0.10),
      new Phaser.Math.Vector2(width * 0.49, height * 0.82),
      new Phaser.Math.Vector2(width * 0.31, height * 0.82)
    ], true);
    beams.fillStyle(0x86a4b0, 0.065);
    beams.fillPoints([
      new Phaser.Math.Vector2(width * 0.79, height * 0.10),
      new Phaser.Math.Vector2(width * 0.84, height * 0.10),
      new Phaser.Math.Vector2(width * 0.68, height * 0.82),
      new Phaser.Math.Vector2(width * 0.53, height * 0.82)
    ], true);
    this.animateSpotlights();
  }

  private createDust(): void {
    const width = Math.max(1, this.scale.width);
    const height = Math.max(1, this.scale.height);
    for (let i = 0; i < 24; i += 1) {
      const x = ((i * 137.5) % 997) / 997 * width;
      const y = height * (0.25 + ((i * 53) % 58) / 100);
      const mote = this.add.circle(x, y, i % 5 === 0 ? 1.8 : 1.1, i % 4 === 0 ? 0xd8a16d : 0xb9c1bd, 0.28);
      mote.setDepth(-8);
      this.dust.push({ sprite: mote, index: i });
      this.animateDust(mote, i);
    }
  }

  private repositionDust(): void {
    const width = Math.max(1, this.scale.width);
    const height = Math.max(1, this.scale.height);
    this.dust.forEach(({ sprite, index }) => {
      this.tweens.killTweensOf(sprite);
      const x = ((index * 137.5) % 997) / 997 * width;
      const y = height * (0.25 + ((index * 53) % 58) / 100);
      sprite.setPosition(x, y);
      this.animateDust(sprite, index);
    });
  }

  private animateSpotlights(): void {
    if (!this.beams) return;
    this.tweens.killTweensOf(this.beams);
    this.beams.setAlpha(0.72);
    if (this.reducedMotion) return;
    this.tweens.add({
      targets: this.beams,
      alpha: 1,
      duration: 2600,
      yoyo: true,
      repeat: -1,
      angle: 1.6,
      ease: 'Sine.easeInOut'
    });
  }

  private setReducedMotion(reducedMotion: boolean): void {
    if (this.reducedMotion === reducedMotion) return;
    this.reducedMotion = reducedMotion;
    this.animateSpotlights();
    this.dust.forEach(({ sprite, index }) => {
      this.tweens.killTweensOf(sprite);
      if (this.reducedMotion) {
        sprite.setAlpha(0.2);
      } else {
        this.animateDust(sprite, index);
      }
    });
  }

  private animateDust(sprite: Phaser.GameObjects.Arc, index: number): void {
    if (this.reducedMotion) {
      sprite.setAlpha(0.2);
      return;
    }
    this.tweens.add({
      targets: sprite,
      y: sprite.y - (12 + (index % 5) * 5),
      alpha: { from: 0.08, to: 0.38 },
      duration: 3600 + (index % 7) * 430,
      delay: index * 95,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  private drawVenueBackdrop(graphics: Phaser.GameObjects.Graphics, width: number, height: number): void {
    // Heavy side curtains frame the stage instead of reading as an outdoor skyline.
    graphics.fillStyle(0x171116, 0.82);
    graphics.fillRect(0, height * 0.14, width * 0.085, height * 0.66);
    graphics.fillRect(width * 0.915, height * 0.14, width * 0.085, height * 0.66);
    graphics.lineStyle(2, 0x5c3438, 0.22);
    for (let i = 0; i < 6; i += 1) {
      const leftX = width * (0.012 + i * 0.012);
      const rightX = width * (0.988 - i * 0.012);
      graphics.lineBetween(leftX, height * 0.15, leftX, height * 0.79);
      graphics.lineBetween(rightX, height * 0.15, rightX, height * 0.79);
    }

    // PA speaker stacks at both edges of the venue.
    this.drawSpeakerCabinet(graphics, width * 0.035, height * 0.48, width * 0.075, height * 0.28);
    this.drawSpeakerCabinet(graphics, width * 0.89, height * 0.48, width * 0.075, height * 0.28);

    // Small backline cabinets behind the musician's performance area.
    this.drawSpeakerCabinet(graphics, width * 0.23, height * 0.665, width * 0.075, height * 0.12);
    this.drawSpeakerCabinet(graphics, width * 0.695, height * 0.665, width * 0.075, height * 0.12);

    // Floor monitors angled toward the performers.
    graphics.fillStyle(0x090c10, 0.9);
    graphics.fillPoints([
      new Phaser.Math.Vector2(width * 0.38, height * 0.81),
      new Phaser.Math.Vector2(width * 0.46, height * 0.81),
      new Phaser.Math.Vector2(width * 0.44, height * 0.76),
      new Phaser.Math.Vector2(width * 0.39, height * 0.76)
    ], true);
    graphics.fillPoints([
      new Phaser.Math.Vector2(width * 0.54, height * 0.81),
      new Phaser.Math.Vector2(width * 0.62, height * 0.81),
      new Phaser.Math.Vector2(width * 0.61, height * 0.76),
      new Phaser.Math.Vector2(width * 0.56, height * 0.76)
    ], true);
    graphics.lineStyle(1, 0xc58b55, 0.24);
    graphics.lineBetween(width * 0.39, height * 0.77, width * 0.44, height * 0.77);
    graphics.lineBetween(width * 0.56, height * 0.77, width * 0.61, height * 0.77);
  }

  private drawSpeakerCabinet(
    graphics: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    cabinetWidth: number,
    cabinetHeight: number
  ): void {
    graphics.fillStyle(0x080b0f, 0.94);
    graphics.fillRoundedRect(x, y, cabinetWidth, cabinetHeight, 3);
    graphics.lineStyle(1, 0x9b8a76, 0.2);
    graphics.strokeRoundedRect(x, y, cabinetWidth, cabinetHeight, 3);
    const centerX = x + cabinetWidth / 2;
    const driverRadius = Math.min(cabinetWidth, cabinetHeight) * 0.28;
    graphics.fillStyle(0x1b2228, 0.98);
    graphics.fillCircle(centerX, y + cabinetHeight * 0.34, driverRadius);
    graphics.fillCircle(centerX, y + cabinetHeight * 0.73, driverRadius * 0.72);
    graphics.lineStyle(1, 0x879197, 0.22);
    graphics.strokeCircle(centerX, y + cabinetHeight * 0.34, driverRadius);
    graphics.strokeCircle(centerX, y + cabinetHeight * 0.73, driverRadius * 0.72);
    graphics.fillStyle(0x777f82, 0.2);
    graphics.fillCircle(centerX, y + cabinetHeight * 0.34, driverRadius * 0.28);
    graphics.fillCircle(centerX, y + cabinetHeight * 0.73, driverRadius * 0.2);
  }
}
