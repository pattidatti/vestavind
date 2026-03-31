import { getState, setState } from "../GameState";
import type { GameState } from "../GameState";

export interface Milestone {
  id: string;
  name: string;
  description: string;
  rank: string;
  check: (state: GameState) => boolean;
  order: number;
}

export const RANK_NAMES: Record<string, string> = {
  sjømann: "Sjømann",
  kysthandler: "Kysthandler",
  kartlegger: "Kartlegger",
  handelsmann: "Handelsmann",
  erobrer: "Erobrer",
};

export const MILESTONES: Milestone[] = [
  {
    id: "kysthandler",
    name: "Kysthandler",
    description: "Tjen dine første 1000 dukater",
    rank: "kysthandler",
    check: (s) => s.maxDukater >= 1000,
    order: 1,
  },
  {
    id: "kartlegger",
    name: "Kartlegger",
    description: "Oppdag 10 byer",
    rank: "kartlegger",
    check: (s) => s.discoveredCities.length >= 10,
    order: 2,
  },
  {
    id: "handelsmann",
    name: "Handelsmann",
    description: "Eier en utpost med produksjon",
    rank: "handelsmann",
    check: (s) => s.outposts.some((o) => o.buildings.length > 0),
    order: 3,
  },
  {
    id: "erobrer",
    name: "Erobrer",
    description: "Ta kontroll over en eksisterende by",
    rank: "erobrer",
    check: (s) => s.conqueredCities.length >= 1,
    order: 6,
  },
];

export class CampaignSystem {
  check(): void {
    const state = getState();

    for (const milestone of MILESTONES) {
      if (state.completedMilestones.includes(milestone.id)) continue;

      if (milestone.check(state)) {
        setState({
          completedMilestones: [...state.completedMilestones, milestone.id],
          currentRank: milestone.rank,
          pendingMilestone: milestone.id,
        });
        break;
      }
    }
  }
}
