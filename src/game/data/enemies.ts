import type { Cargo } from "../GameState";

export interface EnemyShip {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  attack: number;
  speed: number;
  crew: number;
  cargo: Cargo[];
  dukater: number;
}

export interface EnemyTemplate {
  id: string;
  name: string;
  maxHp: number;
  attack: number;
  speed: number;
  crew: number;
  lootDukater: [number, number]; // min, max
  lootItems: string[];
}

export const ENEMY_TEMPLATES: EnemyTemplate[] = [
  {
    id: "pirat_slupp",
    name: "Piratslupp",
    maxHp: 40,
    attack: 8,
    speed: 70,
    crew: 5,
    lootDukater: [20, 80],
    lootItems: ["fisk", "tekstil"],
  },
  {
    id: "pirat_brigg",
    name: "Piratbrigg",
    maxHp: 70,
    attack: 15,
    speed: 55,
    crew: 12,
    lootDukater: [50, 200],
    lootItems: ["malm", "tekstil", "korn"],
  },
  {
    id: "plyndrer",
    name: "Plyndrer",
    maxHp: 55,
    attack: 12,
    speed: 65,
    crew: 8,
    lootDukater: [30, 120],
    lootItems: ["tømmer", "fisk"],
  },
];

export function spawnEnemy(template: EnemyTemplate): EnemyShip {
  const dukater =
    template.lootDukater[0] +
    Math.floor(
      Math.random() * (template.lootDukater[1] - template.lootDukater[0])
    );

  // Random loot: 1-2 items from template
  const cargo: Cargo[] = [];
  const numItems = 1 + Math.floor(Math.random() * 2);
  for (let i = 0; i < numItems; i++) {
    const itemId =
      template.lootItems[Math.floor(Math.random() * template.lootItems.length)];
    const existing = cargo.find((c) => c.itemId === itemId);
    if (existing) {
      existing.quantity += 1 + Math.floor(Math.random() * 3);
    } else {
      cargo.push({ itemId, quantity: 1 + Math.floor(Math.random() * 3) });
    }
  }

  return {
    id: template.id,
    name: template.name,
    hp: template.maxHp,
    maxHp: template.maxHp,
    attack: template.attack,
    speed: template.speed,
    crew: template.crew,
    cargo,
    dukater,
  };
}
