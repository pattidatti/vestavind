import { getState, setState, removeCargo } from "../GameState";
import type { CrewRole } from "../data/crew";

const FOOD_INTERVAL = 60000; // Consume food every 60 seconds
const MORALE_PORT_BOOST = 15;
const MORALE_HUNGRY_PENALTY = 8;
const MORALE_TRAVEL_DECAY = 1; // per food interval when not in port

export class CrewSystem {
  private foodTimer: number = 0;
  private wasInPort: boolean = false;

  update(delta: number): void {
    const state = getState();
    if (state.crew.length === 0) return;

    this.foodTimer += delta;

    // Port morale boost (once on entering port)
    const inPort = state.currentCity !== null;
    if (inPort && !this.wasInPort) {
      setState({
        morale: Math.min(100, state.morale + MORALE_PORT_BOOST),
      });
    }
    this.wasInPort = inPort;

    // Food consumption every interval
    if (this.foodTimer >= FOOD_INTERVAL) {
      this.foodTimer = 0;
      this.consumeFood();
    }
  }

  private consumeFood(): void {
    const state = getState();
    const crewCount = state.crew.length;
    if (crewCount === 0) return;

    // Each crew member eats: try fisk first, then korn
    let fed = 0;
    const foodNeeded = Math.ceil(crewCount / 3); // 1 food per 3 crew

    for (let i = 0; i < foodNeeded; i++) {
      if (removeCargo("fisk", 1)) {
        fed++;
      } else if (removeCargo("korn", 1)) {
        fed++;
      }
    }

    if (fed < foodNeeded) {
      // Not enough food — morale drops
      setState({
        morale: Math.max(0, state.morale - MORALE_HUNGRY_PENALTY),
      });
    } else {
      // Slight morale decay when traveling (not in port)
      if (state.currentCity === null) {
        setState({
          morale: Math.max(0, state.morale - MORALE_TRAVEL_DECAY),
        });
      }
    }
  }

  /** Count crew of a specific role */
  static countRole(role: CrewRole): number {
    return getState().crew.filter((c) => c.role === role).length;
  }

  /** Get wind efficiency bonus from navigators */
  static getWindBonus(): number {
    const navs = CrewSystem.countRole("navigatør");
    return 1.0 + navs * 0.15; // +15% per navigator
  }

  /** Get fog reveal radius bonus from scouts */
  static getFogBonus(): number {
    const scouts = CrewSystem.countRole("speider");
    return scouts * 3; // +3 tiles per scout
  }

  /** Get combat damage bonus from gunners */
  static getCombatBonus(): number {
    const gunners = CrewSystem.countRole("kanonier");
    return gunners * 5; // +5 damage per gunner
  }

  /** Get trade price bonus from merchants */
  static getTradeDiscount(): number {
    const merchants = CrewSystem.countRole("handelsmann");
    return merchants * 0.05; // 5% discount per merchant
  }

  /** Get boarding strength (total crew count + morale factor) */
  static getBoardingStrength(): number {
    const state = getState();
    const moraleFactor = state.morale / 100;
    return state.crew.length * moraleFactor;
  }

  /** Get combat damage reduction from surgeons */
  static getSurgeonReduction(): number {
    const surgeons = CrewSystem.countRole("kirurg");
    return Math.min(0.3, surgeons * 0.1); // up to 30% damage reduction
  }
}
