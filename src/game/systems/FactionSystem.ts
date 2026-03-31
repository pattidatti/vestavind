import { getState, setState } from "../GameState";

export interface FactionData {
  id: string;
  name: string;
  color: string;
  description: string;
}

export const FACTIONS: FactionData[] = [
  {
    id: "nordlys",
    name: "Nordlysalliansen",
    color: "#7ec8e3",
    description: "Hardføre sjøfolk fra nord. Respekterer styrke og oppdagelser.",
  },
  {
    id: "gullkysten",
    name: "Gullkysten",
    color: "#e4b45a",
    description: "Handelsfolk fra sør. Vennlige mot handelspartnere.",
  },
  {
    id: "stormvokterne",
    name: "Stormvokterne",
    color: "#a78bfa",
    description: "Mystiske navigatører fra atlantiske øyer. Handler med alle.",
  },
  {
    id: "jernflåten",
    name: "Jernflåten",
    color: "#ef4444",
    description: "Militær stormakt. Krever tributt, respekterer styrke.",
  },
];

export function getFactionById(id: string): FactionData | undefined {
  return FACTIONS.find((f) => f.id === id);
}

export class FactionSystem {
  /** Get faction data by ID */
  static getFactionData(id: string): FactionData | undefined {
    return getFactionById(id);
  }

  /**
   * Adjust reputation with a faction.
   * Clamped to -100..+100.
   */
  static adjustReputation(factionId: string, amount: number): void {
    const state = getState();
    const current = state.factionReputation[factionId] ?? 0;
    const newVal = Math.max(-100, Math.min(100, current + amount));
    setState({
      factionReputation: {
        ...state.factionReputation,
        ...{ [factionId]: newVal },
      },
    });
  }

  static getReputation(factionId: string): number {
    return getState().factionReputation[factionId] ?? 0;
  }

  /** Human-readable reputation label */
  static getReputationLabel(rep: number): string {
    if (rep >= 75) return "Alliert";
    if (rep >= 40) return "Vennlig";
    if (rep >= 10) return "Nøytral";
    if (rep >= -10) return "Ukjent";
    if (rep >= -40) return "Mistenksom";
    if (rep >= -75) return "Fiendtlig";
    return "Hatet";
  }

  /** Color for reputation label */
  static getReputationColor(rep: number): string {
    if (rep >= 40) return "#4ade80";
    if (rep >= 10) return "#a3e635";
    if (rep >= -10) return "#fbbf24";
    if (rep >= -40) return "#fb923c";
    return "#ef4444";
  }

  /** Apply trade reputation effect: trading in a city improves faction rep */
  static onTrade(factionId: string, amount: number): void {
    // Small rep gain proportional to trade value
    const gain = Math.max(1, Math.floor(amount / 50));
    FactionSystem.adjustReputation(factionId, gain);
  }

  /** Hostile encounter: city denies port access if rep too low */
  static canAccessPort(factionId: string): boolean {
    return FactionSystem.getReputation(factionId) > -50;
  }

  /** Price modifier based on faction reputation */
  static getPriceModifier(factionId: string): number {
    const rep = FactionSystem.getReputation(factionId);
    // +10% cheaper at max reputation, +10% more expensive at worst
    return 1 - (rep / 100) * 0.1;
  }
}
