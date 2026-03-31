import { getState, setState, addCargo, removeCargo } from "../GameState";
import type { Outpost, OutpostBuilding } from "../GameState";
import { getBuildingType } from "../data/buildings";
import { CITIES } from "../data/cities";
import { FactionSystem } from "./FactionSystem";

const FOUND_COST_DUKATER = 300;
const FOUND_COST_TØMMER = 10;
const MIN_DISTANCE_FROM_CITY = 5; // tiles
const MIN_DISTANCE_FROM_OUTPOST = 5;

let nextOutpostId = 1;

const OUTPOST_NAMES = [
  "Nyvåg", "Fjordheim", "Kystborg", "Sørvåg", "Sjøstrand",
  "Nordkapp", "Bølgehavn", "Ankerstø", "Dragvik", "Vestnes",
  "Saltholm", "Steinvik", "Brattøy", "Lundehavn", "Havgard",
];

export class ColonySystem {
  private mapData: number[][] | null = null;

  setMapData(mapData: number[][]) {
    this.mapData = mapData;
  }

  /** Check if a tile is valid for outpost placement */
  canFoundOutpost(tileX: number, tileY: number): { ok: boolean; reason?: string } {
    if (!this.mapData) return { ok: false, reason: "Kart ikke lastet" };

    // Must be coast tile
    if (this.mapData[tileY]?.[tileX] !== 2) {
      return { ok: false, reason: "Må bygge på kystterreng" };
    }

    const state = getState();

    // Check distance from cities
    for (const city of CITIES) {
      const dist = Math.sqrt((city.x - tileX) ** 2 + (city.y - tileY) ** 2);
      if (dist < MIN_DISTANCE_FROM_CITY) {
        return { ok: false, reason: `For nær ${city.name}` };
      }
    }

    // Check distance from other outposts
    for (const outpost of state.outposts) {
      const dist = Math.sqrt((outpost.x - tileX) ** 2 + (outpost.y - tileY) ** 2);
      if (dist < MIN_DISTANCE_FROM_OUTPOST) {
        return { ok: false, reason: `For nær ${outpost.name}` };
      }
    }

    // Check distance from player cities
    for (const pc of state.playerCities) {
      const dist = Math.sqrt((pc.x - tileX) ** 2 + (pc.y - tileY) ** 2);
      if (dist < MIN_DISTANCE_FROM_OUTPOST) {
        return { ok: false, reason: `For nær ${pc.name}` };
      }
    }

    // Check resources
    if (state.dukater < FOUND_COST_DUKATER) {
      return { ok: false, reason: `Trenger ${FOUND_COST_DUKATER} dukater` };
    }

    const tømmer = state.cargo.find((c) => c.itemId === "tømmer");
    if (!tømmer || tømmer.quantity < FOUND_COST_TØMMER) {
      return { ok: false, reason: `Trenger ${FOUND_COST_TØMMER} tømmer` };
    }

    return { ok: true };
  }

  /** Found a new outpost */
  foundOutpost(tileX: number, tileY: number): Outpost | null {
    const check = this.canFoundOutpost(tileX, tileY);
    if (!check.ok) return null;

    const state = getState();
    const name = OUTPOST_NAMES[state.outposts.length % OUTPOST_NAMES.length];
    const id = `outpost_${nextOutpostId++}`;

    removeCargo("tømmer", FOUND_COST_TØMMER);
    setState({ dukater: state.dukater - FOUND_COST_DUKATER });

    const outpost: Outpost = {
      id,
      name,
      x: tileX,
      y: tileY,
      buildings: [],
      assignedCrew: 0,
    };

    setState({ outposts: [...getState().outposts, outpost] });
    return outpost;
  }

  /** Build a building in an outpost */
  buildBuilding(outpostId: string, buildingId: string): boolean {
    const state = getState();
    const outpost = state.outposts.find((o) => o.id === outpostId);
    if (!outpost) return false;

    const bType = getBuildingType(buildingId);
    if (!bType || bType.levels.length === 0) return false;

    const levelData = bType.levels[0];

    // Check cost
    if (state.dukater < levelData.costDukater) return false;
    for (const mat of levelData.costMaterials) {
      const has = state.cargo.find((c) => c.itemId === mat.itemId);
      if (!has || has.quantity < mat.quantity) return false;
    }

    // Deduct cost
    for (const mat of levelData.costMaterials) {
      removeCargo(mat.itemId, mat.quantity);
    }
    setState({ dukater: getState().dukater - levelData.costDukater });

    // Add building
    const building: OutpostBuilding = {
      buildingId,
      level: 1,
      productionAccumulator: 0,
    };
    outpost.buildings.push(building);
    setState({ outposts: [...getState().outposts] }); // trigger update
    return true;
  }

  /** Tick production for all outposts */
  update(delta: number): void {
    const state = getState();
    const deltaSec = delta / 1000;
    let changed = false;

    for (const outpost of state.outposts) {
      for (const building of outpost.buildings) {
        const bType = getBuildingType(building.buildingId);
        if (!bType || !bType.produces) continue;

        const levelData = bType.levels[Math.min(building.level - 1, bType.levels.length - 1)];
        if (!levelData || levelData.productionRate <= 0) continue;

        building.productionAccumulator += levelData.productionRate * deltaSec;

        if (building.productionAccumulator >= 1) {
          const produced = Math.floor(building.productionAccumulator);
          building.productionAccumulator -= produced;
          addCargo(bType.produces, produced);
          changed = true;
        }
      }
    }

    if (changed) {
      setState({ outposts: [...state.outposts] });
    }
  }

  /** Conquer an existing city */
  static conquerCity(cityId: string): void {
    const state = getState();
    if (state.conqueredCities.includes(cityId)) return;

    const city = CITIES.find((c) => c.id === cityId);
    if (!city) return;

    setState({
      conqueredCities: [...state.conqueredCities, cityId],
    });

    // Major reputation hit with the city's faction
    FactionSystem.adjustReputation(city.faction, -30);
  }

  /** Assign crew to an outpost */
  static assignCrew(outpostId: string, amount: number): void {
    const state = getState();
    const outpost = state.outposts.find((o) => o.id === outpostId);
    if (!outpost) return;

    // Can't assign more crew than total available
    const totalAssigned = state.outposts.reduce((sum, o) => sum + o.assignedCrew, 0);
    const available = state.crew.length - totalAssigned;

    if (amount > 0 && available <= 0) return;
    if (amount < 0 && outpost.assignedCrew <= 0) return;

    outpost.assignedCrew = Math.max(0, outpost.assignedCrew + amount);
    setState({ outposts: [...state.outposts] });
  }
}
