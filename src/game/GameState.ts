import type { CityData } from "./data/cities";
import { ITEMS } from "./data/items";
import type { ItemData } from "./data/items";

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

export interface GameState {
  dukater: number;
  cargo: Cargo[];
  cargoCapacity: number;
  shipSpeed: number;
  shipHp: number;
  shipMaxHp: number;
  discoveredCities: string[];
  currentCity: string | null;
  playerX: number;
  playerY: number;
  notifications: GameNotification[];
  floatingTexts: FloatingText[];
}

let notifCounter = 0;

const INITIAL_STATE: GameState = {
  dukater: 200,
  cargo: [],
  cargoCapacity: 20,
  shipSpeed: 60,
  shipHp: 100,
  shipMaxHp: 100,
  discoveredCities: [],
  currentCity: null,
  playerX: 97 * 16, // Start near Havneby
  playerY: 36 * 16,
  notifications: [],
  floatingTexts: [],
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
  if (existing) {
    existing.quantity += quantity;
  } else {
    state.cargo.push({ itemId, quantity });
  }
  notifyListeners();
  return true;
}

export function removeCargo(itemId: string, quantity: number): boolean {
  const existing = state.cargo.find((c) => c.itemId === itemId);
  if (!existing || existing.quantity < quantity) return false;

  existing.quantity -= quantity;
  if (existing.quantity <= 0) {
    state.cargo = state.cargo.filter((c) => c.itemId !== itemId);
  }
  notifyListeners();
  return true;
}

export function getCityPrice(city: CityData, item: ItemData): { buy: number; sell: number } {
  const base = item.basePrice;
  const produces = city.produces.includes(item.id);
  const demands = city.demands.includes(item.id);

  let buyPrice = base;
  let sellPrice = base;

  if (produces) {
    buyPrice = Math.round(base * 0.6); // Billig å kjøpe der det produseres
    sellPrice = Math.round(base * 0.4);
  } else if (demands) {
    buyPrice = Math.round(base * 1.4);
    sellPrice = Math.round(base * 1.3); // Dyrt å selge der det trengs
  } else {
    buyPrice = Math.round(base * 1.0);
    sellPrice = Math.round(base * 0.7);
  }

  return { buy: buyPrice, sell: sellPrice };
}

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
      state = { ...INITIAL_STATE, ...JSON.parse(saved) };
      notifyListeners();
      return true;
    }
  } catch (e) {
    console.warn("Kunne ikke laste spill:", e);
  }
  return false;
}

export function resetGame() {
  state = { ...INITIAL_STATE, cargo: [] };
  localStorage.removeItem("vestavind_save");
  notifyListeners();
}

export function addNotification(message: string, type: GameNotification["type"] = "info") {
  const id = ++notifCounter;
  setState({
    notifications: [...state.notifications, { id, message, type }],
  });
  setTimeout(() => {
    setState({
      notifications: state.notifications.filter((n) => n.id !== id),
    });
  }, 3000);
}

export function addFloatingText(text: string, color: FloatingText["color"]) {
  const id = ++notifCounter;
  setState({
    floatingTexts: [...state.floatingTexts, { id, text, color }],
  });
  setTimeout(() => {
    setState({
      floatingTexts: state.floatingTexts.filter((f) => f.id !== id),
    });
  }, 1500);
}
