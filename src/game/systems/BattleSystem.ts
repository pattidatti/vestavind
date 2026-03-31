import { getState, setState, addCargo, removeCargo } from "../GameState";
import type { EnemyShip } from "../data/enemies";
import { CrewSystem } from "./CrewSystem";

export type BattleRange = "langt" | "middels" | "nært";
export type BattleAction = "skyt" | "manøvrer_nær" | "manøvrer_fjern" | "borde" | "flykt" | "reparer";

export interface BattleState {
  active: boolean;
  enemy: EnemyShip | null;
  range: BattleRange;
  playerTurn: boolean;
  log: string[];
  result: "none" | "victory_sunk" | "victory_captured" | "fled" | "defeated";
}

const INITIAL_BATTLE: BattleState = {
  active: false,
  enemy: null,
  range: "langt",
  playerTurn: true,
  log: [],
  result: "none",
};

let battleState: BattleState = { ...INITIAL_BATTLE };

export function getBattleState(): BattleState {
  return battleState;
}

export function startBattle(enemy: EnemyShip): void {
  battleState = {
    active: true,
    enemy: { ...enemy },
    range: "langt",
    playerTurn: true,
    log: [`Et fiendtlig skip nærmer seg: ${enemy.name}!`],
    result: "none",
  };
  setState({ currentCity: null }); // Close trade panel if open
}

export function endBattle(): void {
  battleState = { ...INITIAL_BATTLE };
}

function addLog(msg: string): void {
  battleState.log = [...battleState.log, msg];
}

function rangeMultiplier(range: BattleRange): number {
  switch (range) {
    case "nært": return 1.0;
    case "middels": return 0.7;
    case "langt": return 0.4;
  }
}

function rollDamage(base: number, range: BattleRange): number {
  const mult = rangeMultiplier(range);
  const variance = 0.7 + Math.random() * 0.6; // 0.7-1.3
  return Math.round(base * mult * variance);
}

export function playerAction(action: BattleAction): void {
  if (!battleState.active || !battleState.playerTurn || !battleState.enemy) return;

  const state = getState();
  const enemy = battleState.enemy;

  switch (action) {
    case "skyt": {
      const dmg = rollDamage(15 + CrewSystem.getCombatBonus(), battleState.range);
      enemy.hp -= dmg;
      addLog(`Du fyrer kanonene! ${dmg} skade på ${enemy.name}.`);
      if (enemy.hp <= 0) {
        enemy.hp = 0;
        battleState.result = "victory_sunk";
        addLog(`${enemy.name} synker! Du plyndrer vraket.`);
        collectLoot(enemy);
        return;
      }
      break;
    }

    case "manøvrer_nær": {
      if (battleState.range === "langt") {
        battleState.range = "middels";
        addLog("Du seiler nærmere. Middels avstand.");
      } else if (battleState.range === "middels") {
        battleState.range = "nært";
        addLog("Du er nå på nært hold!");
      } else {
        addLog("Dere er allerede på nært hold.");
      }
      break;
    }

    case "manøvrer_fjern": {
      if (battleState.range === "nært") {
        battleState.range = "middels";
        addLog("Du tar avstand. Middels avstand.");
      } else if (battleState.range === "middels") {
        battleState.range = "langt";
        addLog("Du seiler unna. Lang avstand.");
      } else {
        addLog("Dere er allerede på lang avstand.");
      }
      break;
    }

    case "borde": {
      if (battleState.range !== "nært") {
        addLog("Du må være på nært hold for å entre!");
        return; // Don't end turn
      }
      // Crew comparison — use actual crew count + morale
      const boardingBase = Math.max(5, CrewSystem.getBoardingStrength());
      const playerStrength = boardingBase + Math.random() * boardingBase;
      const enemyStrength = enemy.crew + Math.random() * enemy.crew;
      if (playerStrength > enemyStrength) {
        battleState.result = "victory_captured";
        addLog(`Entringen lykkes! Du kaprer ${enemy.name}!`);
        collectLoot(enemy);
        // Bonus: capture gives more dukater
        setState({ dukater: state.dukater + Math.round(enemy.dukater * 0.5) });
        return;
      } else {
        const dmg = Math.round(5 + Math.random() * 10);
        setState({ shipHp: Math.max(0, state.shipHp - dmg) });
        addLog(`Entringen mislykkes! Du tar ${dmg} skade i nærkamp.`);
        if (state.shipHp - dmg <= 0) {
          battleState.result = "defeated";
          addLog("Skipet ditt synker...");
          return;
        }
      }
      break;
    }

    case "flykt": {
      const escapeChance = state.shipSpeed / (state.shipSpeed + enemy.speed);
      if (Math.random() < escapeChance) {
        battleState.result = "fled";
        addLog("Du unnslipper i horisonten!");
        return;
      } else {
        addLog("Fluktforsøket mislyktes! Fienden er for rask.");
      }
      break;
    }

    case "reparer": {
      const hasTømmer = state.cargo.find(
        (c) => c.itemId === "tømmer" && c.quantity > 0
      );
      if (!hasTømmer) {
        addLog("Du trenger tømmer for å reparere!");
        return; // Don't end turn
      }
      const repairAmount = 15 + Math.floor(Math.random() * 10);
      const newHp = Math.min(state.shipMaxHp, state.shipHp + repairAmount);
      removeCargo("tømmer", 1);
      setState({ shipHp: newHp });
      addLog(`Du tetter hull og reparerer ${repairAmount} HP. (brukte 1 tømmer)`);
      break;
    }
  }

  // Enemy turn
  battleState.playerTurn = false;
  setTimeout(() => enemyTurn(), 600);
}

function enemyTurn(): void {
  if (!battleState.active || !battleState.enemy) return;

  const state = getState();
  const enemy = battleState.enemy;

  // Simple AI: attack if in range, approach if far, flee if low HP
  if (enemy.hp < enemy.maxHp * 0.2 && Math.random() < 0.5) {
    // Low HP — try to flee
    const escapeChance = enemy.speed / (enemy.speed + state.shipSpeed);
    if (Math.random() < escapeChance) {
      battleState.result = "victory_sunk"; // Enemy fled, count as win but no loot
      addLog(`${enemy.name} flykter! Seieren er din.`);
      return;
    } else {
      addLog(`${enemy.name} prøver å flykte, men du holder dem igjen!`);
    }
  } else if (battleState.range === "langt") {
    // Approach
    battleState.range = "middels";
    addLog(`${enemy.name} seiler mot deg. Middels avstand.`);
  } else if (battleState.range === "middels" && Math.random() < 0.4) {
    // Sometimes approach to close range
    battleState.range = "nært";
    addLog(`${enemy.name} kommer på nært hold!`);
  } else {
    // Attack
    const rawDmg = rollDamage(enemy.attack, battleState.range);
    const dmg = Math.round(rawDmg * (1 - CrewSystem.getSurgeonReduction()));
    const newHp = Math.max(0, state.shipHp - dmg);
    setState({ shipHp: newHp });
    addLog(`${enemy.name} fyrer! ${dmg} skade på deg.`);
    if (newHp <= 0) {
      battleState.result = "defeated";
      addLog("Skipet ditt synker...");
      return;
    }
  }

  battleState.playerTurn = true;
}

function collectLoot(enemy: EnemyShip): void {
  const state = getState();
  setState({ dukater: state.dukater + enemy.dukater });
  addLog(`Plyndret ${enemy.dukater} dukater.`);

  for (const item of enemy.cargo) {
    if (addCargo(item.itemId, item.quantity)) {
      addLog(`Plyndret ${item.quantity}x ${item.itemId}.`);
    }
  }
}
