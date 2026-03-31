import Phaser from "phaser";
import { TILE_SIZE } from "../constants";

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  preload() {
    // Generate placeholder textures programmatically
    this.createPlaceholderTextures();

    // #17: Generate sound effects
    this.createSounds();

    // Show loading text
    const { width, height } = this.scale;
    const text = this.add.text(width / 2, height / 2, "Laster Vestavind...", {
      fontSize: "24px",
      color: "#c4a882",
      fontFamily: "monospace",
    });
    text.setOrigin(0.5);
  }

  create() {
    this.scene.start("WorldScene");
  }

  /** #17: Generate basic sound effects using Web Audio API */
  private createSounds() {
    try {
      const audioCtx = new AudioContext();

      // Trade buy sound (coin drop — short descending tone)
      this.generateTone(audioCtx, "sfx_buy", [600, 400], 0.12, "sine");

      // Trade sell sound (coin gain — short ascending tone)
      this.generateTone(audioCtx, "sfx_sell", [400, 800], 0.12, "sine");

      // Collision sound (thud — low noise burst)
      this.generateTone(audioCtx, "sfx_collision", [150, 80], 0.15, "sawtooth");

      // City arrival sound (gentle chime)
      this.generateTone(audioCtx, "sfx_city", [523, 659, 784], 0.2, "sine");

      // Storm warning sound (low rumble)
      this.generateTone(audioCtx, "sfx_storm", [80, 60, 80], 0.4, "sawtooth");

      audioCtx.close();
    } catch {
      // Audio not supported, continue without sound
    }
  }

  private generateTone(
    ctx: AudioContext,
    key: string,
    frequencies: number[],
    duration: number,
    type: OscillatorType
  ) {
    const sampleRate = ctx.sampleRate;
    const totalSamples = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
    const data = buffer.getChannelData(0);
    const segLen = Math.floor(totalSamples / frequencies.length);

    for (let i = 0; i < totalSamples; i++) {
      const segIdx = Math.min(Math.floor(i / segLen), frequencies.length - 1);
      const nextIdx = Math.min(segIdx + 1, frequencies.length - 1);
      const segProgress = (i % segLen) / segLen;
      const freq = frequencies[segIdx] + (frequencies[nextIdx] - frequencies[segIdx]) * segProgress;

      const t = i / sampleRate;
      const envelope = Math.max(0, 1 - i / totalSamples);

      let sample = 0;
      if (type === "sine") {
        sample = Math.sin(2 * Math.PI * freq * t);
      } else if (type === "sawtooth") {
        sample = 2 * ((freq * t) % 1) - 1;
      }

      data[i] = sample * envelope * 0.3;
    }

    // Store as base64 audio for Phaser
    const wavData = this.bufferToWav(buffer);
    const blob = new Blob([wavData], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    this.load.audio(key, url);
    this.load.start();
  }

  private bufferToWav(buffer: AudioBuffer): ArrayBuffer {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const data = buffer.getChannelData(0);
    const numSamples = data.length;
    const bytesPerSample = 2;
    const blockAlign = numChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = numSamples * blockAlign;
    const headerSize = 44;
    const totalSize = headerSize + dataSize;
    const buf = new ArrayBuffer(totalSize);
    const view = new DataView(buf);

    // WAV header
    this.writeString(view, 0, "RIFF");
    view.setUint32(4, totalSize - 8, true);
    this.writeString(view, 8, "WAVE");
    this.writeString(view, 12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bytesPerSample * 8, true);
    this.writeString(view, 36, "data");
    view.setUint32(40, dataSize, true);

    // Write samples
    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      const sample = Math.max(-1, Math.min(1, data[i]));
      view.setInt16(offset, sample * 0x7fff, true);
      offset += 2;
    }

    return buf;
  }

  private writeString(view: DataView, offset: number, str: string) {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }

  private createPlaceholderTextures() {
    // Water tile
    const waterGfx = this.make.graphics({ x: 0, y: 0 });
    waterGfx.fillStyle(0x1a3a5c);
    waterGfx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    waterGfx.fillStyle(0x1e4470);
    waterGfx.fillRect(0, 4, TILE_SIZE, 2);
    waterGfx.fillRect(4, 10, TILE_SIZE - 4, 2);
    waterGfx.generateTexture("water", TILE_SIZE, TILE_SIZE);
    waterGfx.destroy();

    // Deep water tile
    const deepGfx = this.make.graphics({ x: 0, y: 0 });
    deepGfx.fillStyle(0x0e2a45);
    deepGfx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    deepGfx.fillStyle(0x122f4d);
    deepGfx.fillRect(2, 6, TILE_SIZE - 4, 2);
    deepGfx.generateTexture("deep_water", TILE_SIZE, TILE_SIZE);
    deepGfx.destroy();

    // Land tile
    const landGfx = this.make.graphics({ x: 0, y: 0 });
    landGfx.fillStyle(0x4a7a3b);
    landGfx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    landGfx.fillStyle(0x3d6b30);
    landGfx.fillRect(2, 2, 3, 3);
    landGfx.fillRect(10, 8, 4, 3);
    landGfx.generateTexture("land", TILE_SIZE, TILE_SIZE);
    landGfx.destroy();

    // Coast/beach tile
    const coastGfx = this.make.graphics({ x: 0, y: 0 });
    coastGfx.fillStyle(0xc4a882);
    coastGfx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    coastGfx.fillStyle(0xb89b74);
    coastGfx.fillRect(0, 12, TILE_SIZE, 4);
    coastGfx.generateTexture("coast", TILE_SIZE, TILE_SIZE);
    coastGfx.destroy();

    // Mountain tile
    const mtnGfx = this.make.graphics({ x: 0, y: 0 });
    mtnGfx.fillStyle(0x4a7a3b);
    mtnGfx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    mtnGfx.fillStyle(0x888888);
    mtnGfx.fillTriangle(8, 2, 2, 14, 14, 14);
    mtnGfx.fillStyle(0xaaaaaa);
    mtnGfx.fillTriangle(8, 2, 5, 8, 11, 8);
    mtnGfx.generateTexture("mountain", TILE_SIZE, TILE_SIZE);
    mtnGfx.destroy();

    // Ship sprite (16x16 pixel ship facing up)
    const shipGfx = this.make.graphics({ x: 0, y: 0 });
    // Hull
    shipGfx.fillStyle(0x8b6914);
    shipGfx.fillRect(6, 4, 4, 10);
    shipGfx.fillRect(5, 6, 6, 6);
    // Mast
    shipGfx.fillStyle(0x654321);
    shipGfx.fillRect(7, 2, 2, 12);
    // Sail
    shipGfx.fillStyle(0xf5f5dc);
    shipGfx.fillRect(4, 7, 3, 6);
    shipGfx.fillRect(9, 7, 3, 6);
    shipGfx.generateTexture("ship", TILE_SIZE, TILE_SIZE);
    shipGfx.destroy();

    // City marker
    const cityGfx = this.make.graphics({ x: 0, y: 0 });
    cityGfx.fillStyle(0xd4a44a);
    cityGfx.fillRect(4, 4, 8, 8);
    cityGfx.fillStyle(0xc4943a);
    cityGfx.fillRect(6, 2, 4, 2);
    cityGfx.fillStyle(0xe4b45a);
    cityGfx.fillRect(6, 6, 4, 4);
    cityGfx.generateTexture("city", TILE_SIZE, TILE_SIZE);
    cityGfx.destroy();

    // Outpost marker (palisade + green flag)
    const outpostGfx = this.make.graphics({ x: 0, y: 0 });
    outpostGfx.fillStyle(0x8b6914);
    outpostGfx.fillRect(3, 5, 10, 9);
    outpostGfx.fillStyle(0x654321);
    outpostGfx.fillRect(7, 1, 2, 8);
    outpostGfx.fillStyle(0x22aa44);
    outpostGfx.fillRect(5, 1, 2, 3);
    outpostGfx.generateTexture("outpost", TILE_SIZE, TILE_SIZE);
    outpostGfx.destroy();

    // Fog tile (dark overlay)
    const fogGfx = this.make.graphics({ x: 0, y: 0 });
    fogGfx.fillStyle(0x0a1628);
    fogGfx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    fogGfx.generateTexture("fog", TILE_SIZE, TILE_SIZE);
    fogGfx.destroy();

    // Enemy ship sprite (16x16 red-sailed ship)
    const enemyGfx = this.make.graphics({ x: 0, y: 0 });
    enemyGfx.fillStyle(0x5a3010);
    enemyGfx.fillRect(6, 4, 4, 10);
    enemyGfx.fillRect(5, 6, 6, 6);
    enemyGfx.fillStyle(0x3a2010);
    enemyGfx.fillRect(7, 2, 2, 12);
    enemyGfx.fillStyle(0xaa2222);
    enemyGfx.fillRect(4, 7, 3, 6);
    enemyGfx.fillRect(9, 7, 3, 6);
    enemyGfx.generateTexture("enemy_ship", TILE_SIZE, TILE_SIZE);
    enemyGfx.destroy();

    // Wind arrow
    const windGfx = this.make.graphics({ x: 0, y: 0 });
    windGfx.fillStyle(0xffffff);
    windGfx.fillTriangle(8, 0, 2, 12, 14, 12);
    windGfx.generateTexture("wind_arrow", TILE_SIZE, TILE_SIZE);
    windGfx.destroy();

    // Wake particle (small white dot)
    const wakeGfx = this.make.graphics({ x: 0, y: 0 });
    wakeGfx.fillStyle(0xaaddff);
    wakeGfx.fillCircle(2, 2, 2);
    wakeGfx.generateTexture("wake_particle", 4, 4);
    wakeGfx.destroy();

    // Destination marker (ring/ripple for click-to-move target)
    const destGfx = this.make.graphics({ x: 0, y: 0 });
    destGfx.lineStyle(2, 0xaaddff, 0.8);
    destGfx.strokeCircle(8, 8, 6);
    destGfx.lineStyle(1, 0xaaddff, 0.4);
    destGfx.strokeCircle(8, 8, 10);
    destGfx.generateTexture("destination_marker", 20, 20);
    destGfx.destroy();
  }
}
