import type { CityData } from "./data/cities";
import { ITEMS } from "./data/items";
import type { ItemData } from "./data/items";
import { TILE_SIZE } from "./constants";
import type { CrewMember } from "./data/crew";
import { getBuildingType, BUILDING_TYPES } from "./data/buildings";
import type { BuildingType } from "./data/buildings";

const SPAWN_TILE_X = 97;
const SPAWN_TILE_Y = 36;

export interface Cargo {
  itemId: string;
  quantity: number;
}

export interface GameNotification {
  id: number;
  message: string;
  type: "info" | "success" | "warning";
}

export interface FloatingText {
  id: number;
  text: string;
  color: "green" | "red";
}

export interface TradeLogEntry {
  id: number;
  itemName: string;
  cityName: string;
  type: "buy" | "sell";
  price: number;
  quantity: number;
  timestamp: number;
}

export interface TradeContract {
  id: number;
  itemId: string;
  itemName: string;
  targetCityId: string;
  targetCityName: string;
  quantity: number;
  delivered: number;
  reward: number;
  expiresAt: number; // game time in ms
}

export interface ShipUpgrade {
  id: string;
  name: string;
  description: string;
  cost: number;
  applied: boolean;
}

export interface OutpostBuilding {
  buildingId: string;
  level: number;
  productionAccumulator: number; // fractional items produced so far
}

export interface Outpost {
  id: string;
  name: string;
  x: number;
  y: number;
  buildings: OutpostBuilding[];
  assignedCrew: number;
}

/** A player-owned city with buildings and local storage */
export interface PlayerCity {
  id: string;
  name: string;
  x: number; // tile x
  y: number; // tile y
  buildings: CityBuilding[];
  storage: Record<string, number>; // itemId -> quantity
  storageCapacity: number; // base capacity (lager buildings add more)
}

export interface CityBuilding {
  buildingId: string;
  level: number; // 1-indexed (level 1 = first tier)
  productionAccumulator: number; // fractional items accumulated
}

export interface GameState {
  dukater: number;
  cargo: Cargo[];
  cargoCapacity: number;
  shipSpeed: number;
  shipHp: number;
  shipMaxHp: number;
  discoveredCities: string[];
  currentCity: string | null;
  currentOutpost: string | null;
  playerX: number;
  playerY: number;
  maxDukater: number;
  completedMilestones: string[];
  currentRank: string;
  pendingMilestone: string | null;
  crew: CrewMember[];
  crewCapacity: number;
  morale: number;
  notifications: GameNotification[];
  floatingTexts: FloatingText[];
  tradeLog: TradeLogEntry[];
  contracts: TradeContract[];
  factionReputation: Record<string, number>;
  upgrades: string[]; // IDs of purchased upgrades
  gameTime: number; // total elapsed game time in ms
  stormActive: boolean;
  stormTimer: number;
  stormIntensity: number;
  outposts: Outpost[];
  conqueredCities: string[];
  playerCities: PlayerCity[];
  currentPlayerCity: string | null; // id of player city we're docked at
}

let notifCounter = 0;
const activeTimers = new Set<ReturnType<typeof setTimeout>>();

export const SHIP_UPGRADES: ShipUpgrade[] = [
  {
    id: "sail_1",
    name: "Forsterket seil",
    description: "Øker fart med 20%",
    cost: 150,
    applied: false,
  },
  {
    id: "sail_2",
    name: "Silkeseil",
    description: "Øker fart med ytterligere 25%",
    cost: 400,
    applied: false,
  },
  {
    id: "hull_1",
    name: "Eikeskrog",
    description: "Øker maks HP til 150",
    cost: 200,
    applied: false,
  },
  {
    id: "hull_2",
    name: "Jernbeslått skrog",
    description: "Øker maks HP til 200",
    cost: 500,
    applied: false,
  },
  {
    id: "cargo_1",
    name: "Utvidet lasterom",
    description: "Øker kapasitet til 30",
    cost: 250,
    applied: false,
  },
  {
    id: "cargo_2",
    name: "Dobbelt lasterom",
    description: "Øker kapasitet til 40",
    cost: 600,
    applied: false,
  },
];

const INITIAL_STATE: GameState = {
  dukater: 200,
  cargo: [],
  cargoCapacity: 20,
  shipSpeed: 60,
  shipHp: 100,
  shipMaxHp: 100,
  discoveredCities: [],
  currentCity: null,
  currentOutpost: null,
  playerX: SPAWN_TILE_X * TILE_SIZE,
  playerY: SPAWN_TILE_Y * TILE_SIZE,
  maxDukater: 200,
  completedMilestones: [],
  currentRank: "sjømann",
  pendingMilestone: null,
  crew: [],
  crewCapacity: 10,
  morale: 75,
  notifications: [],
  floatingTexts: [],
  tradeLog: [],
  contracts: [],
  factionReputation: {
    nordlys: 0,
    gullkysten: 0,
    stormvokterne: 0,
    jernflåten: -20,
  },
  upgrades: [],
  gameTime: 0,
  stormActive: false,
  stormTimer: 0,
  stormIntensity: 0,
  outposts: [],
  conqueredCities: [],
  playerCities: [
    {
      id: "hjemby",
      name: "Hjemhavn",
      x: SPAWN_TILE_X,
      y: SPAWN_TILE_Y,
      buildings: [
        { buildingId: "gård", level: 1, productionAccumulator: 0 },
        { buildingId: "fiskeri", level: 1, productionAccumulator: 0 },
      ],
      storage: { korn: 5, fisk: 3 },
      storageCapacity: 30,
    },
  ],
  currentPlayerCity: null,
};

let state: GameState = { ...INITIAL_STATE };

// Event system for React UI updates
type StateListener = (state: GameState) => void;
const listeners: StateListener[] = [];

export function getState(): GameState {
  return state;
}

export function setState(partial: Partial<GameState>) {
  state = { ...state, ...partial };
  if (state.dukater > state.maxDukater) {
    state.maxDukater = state.dukater;
  }
  notifyListeners();
}

export function subscribe(listener: StateListener): () => void {
  listeners.push(listener);
  return () => {
    const idx = listeners.indexOf(listener);
    if (idx >= 0) listeners.splice(idx, 1);
  };
}

function notifyListeners() {
  for (const listener of listeners) {
    listener(state);
  }
}

export function getCargoWeight(): number {
  return state.cargo.reduce((total, c) => {
    const item = ITEMS.find((i) => i.id === c.itemId);
    return total + (item ? item.weight * c.quantity : 0);
  }, 0);
}

export function addCargo(itemId: string, quantity: number): boolean {
  const item = ITEMS.find((i) => i.id === itemId);
  if (!item) return false;

  const currentWeight = getCargoWeight();
  const addWeight = item.weight * quantity;
  if (currentWeight + addWeight > state.cargoCapacity) return false;

  const existing = state.cargo.find((c) => c.itemId === itemId);
  const newCargo = existing
    ? state.cargo.map((c) => c.itemId === itemId ? { ...c, quantity: c.quantity + quantity } : c)
    : [...state.cargo, { itemId, quantity }];
  setState({ cargo: newCargo });
  return true;
}

export function removeCargo(itemId: string, quantity: number): boolean {
  const existing = state.cargo.find((c) => c.itemId === itemId);
  if (!existing || existing.quantity < quantity) return false;

  const newQty = existing.quantity - quantity;
  const newCargo = newQty <= 0
    ? state.cargo.filter((c) => c.itemId !== itemId)
    : state.cargo.map((c) => c.itemId === itemId ? { ...c, quantity: newQty } : c);
  setState({ cargo: newCargo });
  return true;
}

/** Rebalanced pricing with dynamic fluctuation and crew bonuses */
export function getCityPrice(city: CityData, item: ItemData): { buy: number; sell: number } {
  const base = item.basePrice;
  const produces = city.produces.includes(item.id);
  const demands = city.demands.includes(item.id);

  // Dynamic price fluctuation based on game time (±15%)
  const timeFactor = Math.sin(state.gameTime * 0.00003 + hashCode(city.id + item.id) * 0.1);
  const fluctuation = 1 + timeFactor * 0.15;

  let buyMultiplier: number;
  let sellMultiplier: number;

  if (produces) {
    buyMultiplier = 0.5;   // Billig å kjøpe der det produseres
    sellMultiplier = 0.8;  // OK å selge, men bedre annetsteds
  } else if (demands) {
    buyMultiplier = 1.5;   // Dyrt å kjøpe der det trengs
    sellMultiplier = 1.5;  // Lønnsomt å selge der det trengs!
  } else {
    buyMultiplier = 1.0;
    sellMultiplier = 0.85;
  }

  // Apply faction reputation bonus (up to ±10%)
  const rep = state.factionReputation[city.faction] || 0;
  const repBonus = Math.min(rep, 100) / 1000; // 0 to 0.1
  buyMultiplier -= repBonus;    // Better rep = cheaper buying
  sellMultiplier += repBonus;   // Better rep = better selling

  let buyPrice = Math.max(1, Math.round(base * buyMultiplier * fluctuation));
  let sellPrice = Math.max(1, Math.round(base * sellMultiplier * fluctuation));

  // Merchant crew bonus: reduce buy price, increase sell price
  const merchants = state.crew.filter((c) => c.role === "handelsmann").length;
  if (merchants > 0) {
    const discount = merchants * 0.05;
    buyPrice = Math.round(buyPrice * (1 - discount));
    sellPrice = Math.round(sellPrice * (1 + discount));
  }

  return { buy: buyPrice, sell: sellPrice };
}

/** Simple hash for deterministic per-city-item fluctuation phase */
function hashCode(s: string): number {
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = ((hash << 5) - hash) + s.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

/** Apply collision damage to ship */
export function applyCollisionDamage(amount: number) {
  const newHp = Math.max(0, state.shipHp - amount);
  setState({ shipHp: newHp });
  if (newHp <= 0) {
    addNotification("Skipet ditt synker! Du blir reddet til nærmeste havn.", "warning");
    // Reset HP and teleport to start
    setState({
      shipHp: Math.round(state.shipMaxHp * 0.25),
      playerX: SPAWN_TILE_X * TILE_SIZE,
      playerY: SPAWN_TILE_Y * TILE_SIZE,
      dukater: Math.max(0, state.dukater - 50),
    });
  }
}

/** Repair ship at city */
export function repairShip(): { cost: number; repaired: number } | null {
  const missing = state.shipMaxHp - state.shipHp;
  if (missing <= 0) return null;

  const costPerHp = 1;
  const cost = Math.min(missing * costPerHp, state.dukater);
  const repaired = Math.floor(cost / costPerHp);
  if (repaired <= 0) return null;

  setState({
    shipHp: state.shipHp + repaired,
    dukater: state.dukater - cost,
  });
  return { cost, repaired };
}

/** Purchase a ship upgrade */
export function purchaseUpgrade(upgradeId: string): boolean {
  if (state.upgrades.includes(upgradeId)) return false;
  const upgrade = SHIP_UPGRADES.find((u) => u.id === upgradeId);
  if (!upgrade || state.dukater < upgrade.cost) return false;

  // Check prerequisites (must buy tier 1 before tier 2)
  if (upgradeId === "sail_2" && !state.upgrades.includes("sail_1")) return false;
  if (upgradeId === "hull_2" && !state.upgrades.includes("hull_1")) return false;
  if (upgradeId === "cargo_2" && !state.upgrades.includes("cargo_1")) return false;

  const newUpgrades = [...state.upgrades, upgradeId];
  const updates: Partial<GameState> = {
    dukater: state.dukater - upgrade.cost,
    upgrades: newUpgrades,
  };

  // Apply upgrade effects
  if (upgradeId === "sail_1") updates.shipSpeed = 72;
  if (upgradeId === "sail_2") updates.shipSpeed = 90;
  if (upgradeId === "hull_1") { updates.shipMaxHp = 150; updates.shipHp = 150; }
  if (upgradeId === "hull_2") { updates.shipMaxHp = 200; updates.shipHp = 200; }
  if (upgradeId === "cargo_1") updates.cargoCapacity = 30;
  if (upgradeId === "cargo_2") updates.cargoCapacity = 40;

  setState(updates);
  return true;
}

/** Increase faction reputation from trading */
export function addFactionReputation(faction: string, amount: number) {
  const current = state.factionReputation[faction] || 0;
  setState({
    factionReputation: {
      ...state.factionReputation,
      [faction]: Math.max(-100, Math.min(100, current + amount)),
    },
  });
}

/** Add entry to trade log */
export function addTradeLogEntry(entry: Omit<TradeLogEntry, "id" | "timestamp">) {
  const id = ++notifCounter;
  const log = [...state.tradeLog, { ...entry, id, timestamp: state.gameTime }];
  // Keep only last 20 entries
  if (log.length > 20) log.splice(0, log.length - 20);
  setState({ tradeLog: log });
}

/** Generate a random trade contract */
export function generateContract(cities: CityData[]): TradeContract | null {
  const discovered = cities.filter((c) => state.discoveredCities.includes(c.id));
  if (discovered.length < 2) return null;
  if (state.contracts.length >= 3) return null;

  const targetCity = discovered[Math.floor(Math.random() * discovered.length)];
  const demandItems = targetCity.demands
    .map((id) => ITEMS.find((i) => i.id === id))
    .filter(Boolean) as ItemData[];
  if (demandItems.length === 0) return null;

  const item = demandItems[Math.floor(Math.random() * demandItems.length)];
  const quantity = 3 + Math.floor(Math.random() * 5); // 3-7 items
  const reward = Math.round(item.basePrice * quantity * 1.5); // 150% of base value

  const contract: TradeContract = {
    id: ++notifCounter,
    itemId: item.id,
    itemName: item.name,
    targetCityId: targetCity.id,
    targetCityName: targetCity.name,
    quantity,
    delivered: 0,
    reward,
    expiresAt: state.gameTime + 300000, // 5 minutes
  };

  setState({ contracts: [...state.contracts, contract] });
  addNotification(`Ny kontrakt: Lever ${quantity} ${item.name} til ${targetCity.name}!`, "info");
  return contract;
}

/** Check and fulfill contracts when selling at a city */
export function checkContracts(cityId: string, itemId: string, quantity: number): number {
  let bonusEarned = 0;
  const updatedContracts = state.contracts.map((c) => {
    if (c.targetCityId === cityId && c.itemId === itemId && c.delivered < c.quantity) {
      const deliver = Math.min(quantity, c.quantity - c.delivered);
      const updated = { ...c, delivered: c.delivered + deliver };
      if (updated.delivered >= updated.quantity) {
        bonusEarned += c.reward;
        addNotification(`Kontrakt fullført! +${c.reward}d bonus!`, "success");
      }
      return updated;
    }
    return c;
  });

  // Remove completed contracts
  setState({
    contracts: updatedContracts.filter((c) => c.delivered < c.quantity),
    dukater: state.dukater + bonusEarned,
  });

  return bonusEarned;
}

/** Remove expired contracts */
export function cleanExpiredContracts() {
  const expired = state.contracts.filter((c) => state.gameTime > c.expiresAt);
  if (expired.length > 0) {
    for (const c of expired) {
      addNotification(`Kontrakt utløpt: ${c.itemName} til ${c.targetCityName}`, "warning");
    }
    setState({
      contracts: state.contracts.filter((c) => state.gameTime <= c.expiresAt),
    });
  }
}

/** Validate and load game with fallback */
export function saveGame() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { notifications, floatingTexts, ...saveable } = state;
    localStorage.setItem("vestavind_save", JSON.stringify(saveable));
  } catch (e) {
    console.warn("Kunne ikke lagre spill:", e);
  }
}

export function loadGame(): boolean {
  try {
    const saved = localStorage.getItem("vestavind_save");
    if (saved) {
      const parsed = JSON.parse(saved);
      // Validate critical fields
      if (
        typeof parsed.dukater !== "number" ||
        typeof parsed.playerX !== "number" ||
        typeof parsed.playerY !== "number" ||
        !Array.isArray(parsed.cargo)
      ) {
        console.warn("Ugyldig lagret spill, starter på nytt");
        return false;
      }
      // Merge with INITIAL_STATE to fill in any missing new fields
      state = {
        ...INITIAL_STATE,
        ...parsed,
        notifications: [],
        floatingTexts: [],
      };
      // Migrate old outpost buildings (productionTimer -> level/productionAccumulator)
      for (const outpost of state.outposts) {
        for (let i = 0; i < outpost.buildings.length; i++) {
          const b = outpost.buildings[i] as unknown as Record<string, unknown>;
          if (!("level" in b)) {
            outpost.buildings[i] = {
              buildingId: b.buildingId as string,
              level: 1,
              productionAccumulator: 0,
            };
          }
        }
      }
      notifyListeners();
      return true;
    }
  } catch (e) {
    console.warn("Kunne ikke laste spill:", e);
  }
  return false;
}

export function resetGame() {
  for (const t of activeTimers) clearTimeout(t);
  activeTimers.clear();
  state = {
    ...INITIAL_STATE,
    cargo: [],
    factionReputation: { ...INITIAL_STATE.factionReputation },
    playerCities: INITIAL_STATE.playerCities.map((c) => ({
      ...c,
      buildings: c.buildings.map((b) => ({ ...b })),
      storage: { ...c.storage },
    })),
  };
  localStorage.removeItem("vestavind_save");
  notifyListeners();
}

export function addNotification(message: string, type: GameNotification["type"] = "info") {
  const id = ++notifCounter;
  setState({
    notifications: [...state.notifications, { id, message, type }],
  });
  const timer = setTimeout(() => {
    activeTimers.delete(timer);
    setState({
      notifications: state.notifications.filter((n) => n.id !== id),
    });
  }, 3000);
  activeTimers.add(timer);
}

export function addFloatingText(text: string, color: FloatingText["color"]) {
  const id = ++notifCounter;
  setState({
    floatingTexts: [...state.floatingTexts, { id, text, color }],
  });
  const timer = setTimeout(() => {
    activeTimers.delete(timer);
    setState({
      floatingTexts: state.floatingTexts.filter((f) => f.id !== id),
    });
  }, 1500);
  activeTimers.add(timer);
}

/** Update storm state */
export function updateStorm(delta: number) {
  const newTime = state.gameTime + delta;
  let stormTimer = state.stormTimer + delta;
  let stormActive = state.stormActive;
  let stormIntensity = state.stormIntensity;

  if (!stormActive) {
    // Check if a storm should start (avg every 2 minutes of sailing)
    if (stormTimer > 120000 + Math.random() * 60000) {
      stormActive = true;
      stormTimer = 0;
      stormIntensity = 0.4 + Math.random() * 0.6; // 0.4-1.0
      addNotification("Storm! Vinden øker og bølgene slår inn!", "warning");
    }
  } else {
    // Storm lasts 15-30 seconds
    if (stormTimer > 15000 + stormIntensity * 15000) {
      stormActive = false;
      stormTimer = 0;
      stormIntensity = 0;
      addNotification("Stormen har lagt seg.", "info");
    }
  }

  setState({
    gameTime: newTime,
    stormTimer,
    stormActive,
    stormIntensity,
  });
}

/** Max quantity of an item that can be bought at a city */
export function getMaxBuyQuantity(city: CityData, item: ItemData): number {
  const { buy } = getCityPrice(city, item);
  const maxByMoney = Math.floor(state.dukater / buy);
  const currentWeight = getCargoWeight();
  const maxByWeight = Math.floor((state.cargoCapacity - currentWeight) / item.weight);
  return Math.max(0, Math.min(maxByMoney, maxByWeight));
}

// ── Player City Functions ──

/** Get total storage capacity for a player city (base + lager buildings) */
export function getCityStorageCapacity(city: PlayerCity): number {
  let cap = city.storageCapacity;
  for (const b of city.buildings) {
    const bt = getBuildingType(b.buildingId);
    if (bt?.effect === "storage" && bt.effectPerLevel) {
      cap += bt.effectPerLevel[b.level - 1] || 0;
    }
  }
  return cap;
}

/** Get total items currently stored in a city */
export function getCityStorageUsed(city: PlayerCity): number {
  return Object.values(city.storage).reduce((sum, qty) => sum + qty, 0);
}

/** Build a new building in a player city */
export function buildInCity(cityId: string, buildingId: string): boolean {
  const city = state.playerCities.find((c) => c.id === cityId);
  if (!city) return false;

  const bt = getBuildingType(buildingId);
  if (!bt) return false;

  // Can't build duplicate production buildings (can have multiple lager/marked though)
  if (bt.produces && city.buildings.some((b) => b.buildingId === buildingId)) return false;

  const levelData = bt.levels[0];
  if (!levelData) return false;

  // Check costs — use city storage for materials
  if (state.dukater < levelData.costDukater) return false;
  for (const mat of levelData.costMaterials) {
    const has = (city.storage[mat.itemId] || 0);
    if (has < mat.quantity) return false;
  }

  // Deduct costs
  const newStorage = { ...city.storage };
  for (const mat of levelData.costMaterials) {
    newStorage[mat.itemId] = (newStorage[mat.itemId] || 0) - mat.quantity;
    if (newStorage[mat.itemId] <= 0) delete newStorage[mat.itemId];
  }

  const newBuilding: CityBuilding = {
    buildingId,
    level: 1,
    productionAccumulator: 0,
  };

  const updatedCity: PlayerCity = {
    ...city,
    buildings: [...city.buildings, newBuilding],
    storage: newStorage,
  };

  setState({
    dukater: state.dukater - levelData.costDukater,
    playerCities: state.playerCities.map((c) => (c.id === cityId ? updatedCity : c)),
  });

  addNotification(`${bt.name} bygget i ${city.name}!`, "success");
  return true;
}

/** Upgrade a building in a player city */
export function upgradeBuilding(cityId: string, buildingIndex: number): boolean {
  const city = state.playerCities.find((c) => c.id === cityId);
  if (!city) return false;

  const building = city.buildings[buildingIndex];
  if (!building) return false;

  const bt = getBuildingType(building.buildingId);
  if (!bt) return false;

  const nextLevel = building.level + 1;
  if (nextLevel > bt.levels.length) return false;

  const levelData = bt.levels[nextLevel - 1];
  if (state.dukater < levelData.costDukater) return false;
  for (const mat of levelData.costMaterials) {
    if ((city.storage[mat.itemId] || 0) < mat.quantity) return false;
  }

  // Deduct costs
  const newStorage = { ...city.storage };
  for (const mat of levelData.costMaterials) {
    newStorage[mat.itemId] = (newStorage[mat.itemId] || 0) - mat.quantity;
    if (newStorage[mat.itemId] <= 0) delete newStorage[mat.itemId];
  }

  const newBuildings = city.buildings.map((b, i) =>
    i === buildingIndex ? { ...b, level: nextLevel } : b
  );

  setState({
    dukater: state.dukater - levelData.costDukater,
    playerCities: state.playerCities.map((c) =>
      c.id === cityId ? { ...c, buildings: newBuildings, storage: newStorage } : c
    ),
  });

  addNotification(`${bt.name} oppgradert til nivå ${nextLevel}!`, "success");
  return true;
}

/** Transfer items from player city storage to ship cargo */
export function loadFromCity(cityId: string, itemId: string, quantity: number): boolean {
  const city = state.playerCities.find((c) => c.id === cityId);
  if (!city) return false;

  const available = city.storage[itemId] || 0;
  const qty = Math.min(quantity, available);
  if (qty <= 0) return false;

  if (!addCargo(itemId, qty)) return false;

  const newStorage = { ...city.storage };
  newStorage[itemId] = (newStorage[itemId] || 0) - qty;
  if (newStorage[itemId] <= 0) delete newStorage[itemId];

  setState({
    playerCities: state.playerCities.map((c) =>
      c.id === cityId ? { ...c, storage: newStorage } : c
    ),
  });

  return true;
}

/** Transfer items from ship cargo to player city storage */
export function unloadToCity(cityId: string, itemId: string, quantity: number): boolean {
  const city = state.playerCities.find((c) => c.id === cityId);
  if (!city) return false;

  const existing = state.cargo.find((c) => c.itemId === itemId);
  if (!existing) return false;
  const qty = Math.min(quantity, existing.quantity);
  if (qty <= 0) return false;

  // Check storage capacity
  const totalCap = getCityStorageCapacity(city);
  const used = getCityStorageUsed(city);
  const canStore = Math.min(qty, totalCap - used);
  if (canStore <= 0) return false;

  if (!removeCargo(itemId, canStore)) return false;

  const newStorage = { ...city.storage };
  newStorage[itemId] = (newStorage[itemId] || 0) + canStore;

  setState({
    playerCities: state.playerCities.map((c) =>
      c.id === cityId ? { ...c, storage: newStorage } : c
    ),
  });

  return true;
}

/** Tick production for all player cities (called from game loop) */
export function updateCityProduction(deltaSec: number) {
  const cities = state.playerCities;
  let changed = false;

  const updatedCities = cities.map((city) => {
    const totalCap = getCityStorageCapacity(city);
    const used = getCityStorageUsed(city);
    if (used >= totalCap) return city; // storage full, no production

    let cityChanged = false;
    const newStorage = { ...city.storage };
    const newBuildings = city.buildings.map((b) => {
      const bt = getBuildingType(b.buildingId);
      if (!bt || !bt.produces || bt.levels.length === 0) return b;

      const levelData = bt.levels[b.level - 1];
      if (!levelData || levelData.productionRate <= 0) return b;

      const newAcc = b.productionAccumulator + levelData.productionRate * deltaSec;
      const produced = Math.floor(newAcc);

      if (produced > 0) {
        // Check storage space
        const currentUsed = Object.values(newStorage).reduce((s, q) => s + q, 0);
        const canProduce = Math.min(produced, totalCap - currentUsed);
        if (canProduce > 0) {
          newStorage[bt.produces] = (newStorage[bt.produces] || 0) + canProduce;
          cityChanged = true;
          return { ...b, productionAccumulator: newAcc - produced };
        }
        // Storage full — cap accumulator at 1 to resume when space frees
        return { ...b, productionAccumulator: Math.min(newAcc, 1) };
      }

      return { ...b, productionAccumulator: newAcc };
    });

    if (cityChanged) {
      changed = true;
      return { ...city, buildings: newBuildings, storage: newStorage };
    }
    // Still update accumulators even if nothing was produced
    const accChanged = newBuildings.some((b, i) => b.productionAccumulator !== city.buildings[i].productionAccumulator);
    if (accChanged) {
      changed = true;
      return { ...city, buildings: newBuildings };
    }
    return city;
  });

  if (changed) {
    setState({ playerCities: updatedCities });
  }
}

/** Get available building types that can be built in a city */
export function getAvailableBuildings(city: PlayerCity): BuildingType[] {
  return BUILDING_TYPES.filter((bt) => {
    // Production buildings: only one of each type
    if (bt.produces) {
      return !city.buildings.some((b) => b.buildingId === bt.id);
    }
    // Utility buildings: allow multiple? For now allow one of each
    return !city.buildings.some((b) => b.buildingId === bt.id);
  });
}
