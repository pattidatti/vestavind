/**
 * Forenklet vindsystem.
 * Vinden har en retning (vinkel i radianer) og styrke.
 * Endres gradvis over tid.
 */
export class WindSystem {
  direction: number; // radianer (0 = nord, PI/2 = øst)
  strength: number; // 0-1

  private targetDirection: number;
  private targetStrength: number;
  private changeTimer: number;

  constructor() {
    this.direction = Math.random() * Math.PI * 2;
    this.strength = 0.3 + Math.random() * 0.5;
    this.targetDirection = this.direction;
    this.targetStrength = this.strength;
    this.changeTimer = 0;
  }

  update(delta: number) {
    this.changeTimer += delta;

    // Endre vindmål hvert 15-30 sekund
    if (this.changeTimer > 15000 + Math.random() * 15000) {
      this.changeTimer = 0;
      this.targetDirection =
        this.direction + (Math.random() - 0.5) * Math.PI * 0.5;
      this.targetStrength = Math.max(
        0.1,
        Math.min(1, this.strength + (Math.random() - 0.5) * 0.3)
      );
    }

    // Interpoler mot mål
    const lerpSpeed = 0.001 * delta;
    this.direction = lerpAngle(this.direction, this.targetDirection, lerpSpeed);
    this.strength += (this.targetStrength - this.strength) * lerpSpeed;
  }

  /**
   * Beregn fartsmultiplikator basert på skipets retning relativt til vinden.
   * Medvind = opp til 1.5x, motvind = ned til 0.4x
   */
  getSpeedMultiplier(shipAngle: number): number {
    const diff = angleDiff(this.direction, shipAngle);
    const alignment = Math.cos(diff); // 1 = medvind, -1 = motvind

    // Medvind: 1.0 - 1.5, motvind: 0.4 - 1.0
    if (alignment >= 0) {
      return 1.0 + alignment * 0.5;
    } else {
      return 1.0 + alignment * 0.6;
    }
  }

  /** Vindretning i grader (for UI) */
  get directionDegrees(): number {
    return ((this.direction * 180) / Math.PI + 360) % 360;
  }

  /** Vindretning som kompassretning */
  get compassDirection(): string {
    const deg = this.directionDegrees;
    const directions = ["N", "NØ", "Ø", "SØ", "S", "SV", "V", "NV"];
    const index = Math.round(deg / 45) % 8;
    return directions[index];
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(t, 1);
}

function angleDiff(a: number, b: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}
