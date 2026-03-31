import { useState } from "react";
import { useGameState } from "../hooks/useGameState";
import { getCargoWeight } from "../../game/GameState";
import { CITIES } from "../../game/data/cities";
import { ITEMS } from "../../game/data/items";
import { getCityPrice } from "../../game/GameState";
import { TradePanel } from "./TradePanel";
import { Notifications } from "./Notifications";
import { Tooltip } from "./Tooltip";

function BarIndicator({
  value,
  max,
  label,
  thresholds,
}: {
  value: number;
  max: number;
  label: string;
  thresholds?: { yellow: number; red: number };
}) {
  const pct = Math.min((value / max) * 100, 100);
  const t = thresholds ?? { yellow: 60, red: 85 };
  const color =
    pct >= t.red ? "bg-red-500" : pct >= t.yellow ? "bg-yellow-500" : "bg-green-500";
  const lowHp = thresholds && t.yellow > t.red && pct <= 25;

  return (
    <div className="flex items-center gap-2">
      <span className="text-amber-200 whitespace-nowrap">{label}</span>
      <div className="relative w-20 h-2.5 bg-gray-700/80 rounded-full overflow-hidden">
        <div
          className={`absolute inset-y-0 left-0 rounded-full transition-all duration-300 ${color} ${lowHp ? "animate-pulse-hp" : ""}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-amber-200/70 text-xs tabular-nums">
        {value}/{max}
      </span>
    </div>
  );
}

function HpBar({ hp, maxHp }: { hp: number; maxHp: number }) {
  const pct = Math.min((hp / maxHp) * 100, 100);
  const color =
    pct <= 25 ? "bg-red-500" : pct <= 50 ? "bg-yellow-500" : "bg-green-500";

  return (
    <div className="flex items-center gap-2">
      <span className="text-amber-200 whitespace-nowrap">HP</span>
      <div className="relative w-20 h-2.5 bg-gray-700/80 rounded-full overflow-hidden">
        <div
          className={`absolute inset-y-0 left-0 rounded-full transition-all duration-300 ${color} ${pct <= 25 ? "animate-pulse-hp" : ""}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-amber-200/70 text-xs tabular-nums">
        {hp}/{maxHp}
      </span>
    </div>
  );
}

export function HUD() {
  const state = useGameState();
  const cargoWeight = getCargoWeight();
  const currentCity = state.currentCity
    ? CITIES.find((c) => c.id === state.currentCity)
    : null;
  const [showPanel, setShowPanel] = useState<"cargo" | "cities" | "log" | "contracts" | null>(null);

  return (
    <div className="pointer-events-none absolute inset-0 z-50">
      {/* Top bar */}
      <div className="pointer-events-auto absolute top-0 left-0 right-0 flex items-center justify-between px-4 py-2 bg-black/60 backdrop-blur-sm border-b border-amber-900/50 text-amber-200 font-mono text-sm">
        <div className="flex items-center gap-6">
          <Tooltip text="Valutaen din. Tjen mer ved handel!">
            <span className="tabular-nums">{state.dukater} dukater</span>
          </Tooltip>
          <Tooltip text="Klikk for å se last. Tyngre varer tar mer plass.">
            <button
              onClick={() => setShowPanel(showPanel === "cargo" ? null : "cargo")}
              className="cursor-pointer"
            >
              <BarIndicator
                value={cargoWeight}
                max={state.cargoCapacity}
                label="Last"
                thresholds={{ yellow: 60, red: 85 }}
              />
            </button>
          </Tooltip>
          <Tooltip text="Skipets helse. Repareres i havn.">
            <HpBar hp={state.shipHp} maxHp={state.shipMaxHp} />
          </Tooltip>
          {state.stormActive && (
            <span className="text-red-400 text-xs animate-pulse-hp">STORM</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {state.contracts.length > 0 && (
            <button
              onClick={() => setShowPanel(showPanel === "contracts" ? null : "contracts")}
              className="pointer-events-auto text-xs text-amber-200/70 hover:text-amber-200 cursor-pointer"
            >
              Kontrakter ({state.contracts.length})
            </button>
          )}
          <button
            onClick={() => setShowPanel(showPanel === "log" ? null : "log")}
            className="pointer-events-auto text-xs text-amber-200/70 hover:text-amber-200 cursor-pointer"
          >
            Logg
          </button>
          <button
            onClick={() => setShowPanel(showPanel === "cities" ? null : "cities")}
            className="pointer-events-auto text-xs text-amber-200/70 hover:text-amber-200 cursor-pointer"
          >
            Byer ({state.discoveredCities.length}/{CITIES.length})
          </button>
        </div>
      </div>

      {/* Dropdown panels */}
      {showPanel === "cargo" && <CargoPanel state={state} onClose={() => setShowPanel(null)} />}
      {showPanel === "cities" && <CityMapPanel state={state} onClose={() => setShowPanel(null)} />}
      {showPanel === "log" && <TradeLogPanel state={state} onClose={() => setShowPanel(null)} />}
      {showPanel === "contracts" && <ContractsPanel state={state} onClose={() => setShowPanel(null)} />}

      {/* Floating texts */}
      {state.floatingTexts.length > 0 && (
        <div className="absolute top-12 left-1/2 flex flex-col items-center gap-1 pointer-events-none">
          {state.floatingTexts.map((ft) => (
            <span
              key={ft.id}
              className={`animate-float-up font-mono text-lg font-bold ${
                ft.color === "green" ? "text-green-400" : "text-red-400"
              }`}
            >
              {ft.text}
            </span>
          ))}
        </div>
      )}

      {/* Notifications */}
      <Notifications />

      {/* City trade panel when nearby */}
      {currentCity && <TradePanel city={currentCity} />}

      {/* Controls hint */}
      <div className="pointer-events-auto absolute bottom-4 left-4 text-amber-200/50 font-mono text-xs">
        WASD/Piltaster: Seil | Scroll: Zoom | Klikk by: Handl
      </div>
    </div>
  );
}

/** #6: Inventory overview panel */
function CargoPanel({ state, onClose }: { state: ReturnType<typeof useGameState>; onClose: () => void }) {
  const cargoWeight = getCargoWeight();
  return (
    <div className="pointer-events-auto absolute top-10 left-4 w-64 bg-gray-900/95 border border-amber-900/60 rounded-lg overflow-hidden font-mono text-sm shadow-2xl">
      <div className="px-3 py-2 border-b border-amber-900/40 flex justify-between items-center">
        <span className="text-amber-200 text-xs font-bold">Last ({cargoWeight}/{state.cargoCapacity})</span>
        <button onClick={onClose} className="text-amber-200/50 hover:text-amber-200 text-xs">&times;</button>
      </div>
      <div className="p-2">
        {state.cargo.length === 0 ? (
          <div className="text-amber-200/40 text-xs py-2 text-center">Tomt lasterom</div>
        ) : (
          state.cargo.map((c) => {
            const item = ITEMS.find((i) => i.id === c.itemId);
            if (!item) return null;
            return (
              <div key={c.itemId} className="flex justify-between text-xs text-amber-100 py-0.5">
                <span>{item.name}</span>
                <span className="text-amber-200/60">{c.quantity} stk (vekt: {c.quantity * item.weight})</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/** #12: City map panel showing discovered cities and their trade profiles */
function CityMapPanel({ state, onClose }: { state: ReturnType<typeof useGameState>; onClose: () => void }) {
  const discovered = CITIES.filter((c) => state.discoveredCities.includes(c.id));

  return (
    <div className="pointer-events-auto absolute top-10 right-4 w-80 bg-gray-900/95 border border-amber-900/60 rounded-lg overflow-hidden font-mono text-sm shadow-2xl max-h-[calc(100vh-5rem)] overflow-y-auto">
      <div className="px-3 py-2 border-b border-amber-900/40 flex justify-between items-center">
        <span className="text-amber-200 text-xs font-bold">Oppdagede byer</span>
        <button onClick={onClose} className="text-amber-200/50 hover:text-amber-200 text-xs">&times;</button>
      </div>
      <div className="p-2 space-y-1">
        {discovered.length === 0 ? (
          <div className="text-amber-200/40 text-xs py-2 text-center">Ingen byer oppdaget ennå</div>
        ) : (
          discovered.map((city) => (
            <div key={city.id} className="bg-amber-900/20 rounded px-2 py-1.5">
              <div className="flex justify-between items-center">
                <span className="text-amber-100 text-xs font-bold">{city.name}</span>
                <span className="text-xs" style={{ color: FACTION_COLORS_MAP[city.faction] }}>{city.faction}</span>
              </div>
              <div className="flex gap-3 mt-0.5">
                <div className="text-xs">
                  <span className="text-green-400/60">Prod: </span>
                  <span className="text-green-400">{city.produces.map((id) => ITEMS.find((i) => i.id === id)?.name).join(", ")}</span>
                </div>
                <div className="text-xs">
                  <span className="text-red-400/60">Vil ha: </span>
                  <span className="text-red-400">{city.demands.map((id) => ITEMS.find((i) => i.id === id)?.name).join(", ")}</span>
                </div>
              </div>
              {/* Show best profit opportunity */}
              <BestDealHint city={city} cargo={state.cargo} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const FACTION_COLORS_MAP: Record<string, string> = {
  nordlys: "#7ec8e3",
  gullkysten: "#e4b45a",
  stormvokterne: "#a78bfa",
  jernflåten: "#ef4444",
};

/** Show what profit the player would make selling current cargo here */
function BestDealHint({ city, cargo }: { city: typeof CITIES[number]; cargo: typeof CITIES extends never ? never : ReturnType<typeof useGameState>["cargo"] }) {
  if (cargo.length === 0) return null;

  let bestProfit = 0;
  let bestItem = "";
  for (const c of cargo) {
    const item = ITEMS.find((i) => i.id === c.itemId);
    if (!item) continue;
    const { sell } = getCityPrice(city, item);
    const profit = sell * c.quantity;
    if (profit > bestProfit) {
      bestProfit = profit;
      bestItem = item.name;
    }
  }

  if (bestProfit > 0) {
    return (
      <div className="text-xs text-amber-200/50 mt-0.5">
        Selg {bestItem} her: ~{bestProfit}d
      </div>
    );
  }
  return null;
}

/** #11: Trade log panel */
function TradeLogPanel({ state, onClose }: { state: ReturnType<typeof useGameState>; onClose: () => void }) {
  return (
    <div className="pointer-events-auto absolute top-10 right-4 w-72 bg-gray-900/95 border border-amber-900/60 rounded-lg overflow-hidden font-mono text-sm shadow-2xl max-h-[calc(100vh-5rem)] overflow-y-auto">
      <div className="px-3 py-2 border-b border-amber-900/40 flex justify-between items-center">
        <span className="text-amber-200 text-xs font-bold">Handelslogg</span>
        <button onClick={onClose} className="text-amber-200/50 hover:text-amber-200 text-xs">&times;</button>
      </div>
      <div className="p-2">
        {state.tradeLog.length === 0 ? (
          <div className="text-amber-200/40 text-xs py-2 text-center">Ingen handler ennå</div>
        ) : (
          [...state.tradeLog].reverse().map((entry) => (
            <div key={entry.id} className="flex justify-between text-xs text-amber-100 py-0.5 border-b border-amber-900/10">
              <span>
                <span className={entry.type === "buy" ? "text-red-400" : "text-green-400"}>
                  {entry.type === "buy" ? "Kjøpt" : "Solgt"}
                </span>{" "}
                {entry.quantity}x {entry.itemName}
              </span>
              <span className="text-amber-200/60">
                {entry.price * entry.quantity}d @ {entry.cityName}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/** #13: Active contracts panel */
function ContractsPanel({ state, onClose }: { state: ReturnType<typeof useGameState>; onClose: () => void }) {
  return (
    <div className="pointer-events-auto absolute top-10 right-4 w-72 bg-gray-900/95 border border-amber-900/60 rounded-lg overflow-hidden font-mono text-sm shadow-2xl">
      <div className="px-3 py-2 border-b border-amber-900/40 flex justify-between items-center">
        <span className="text-amber-200 text-xs font-bold">Kontrakter</span>
        <button onClick={onClose} className="text-amber-200/50 hover:text-amber-200 text-xs">&times;</button>
      </div>
      <div className="p-2">
        {state.contracts.length === 0 ? (
          <div className="text-amber-200/40 text-xs py-2 text-center">Ingen aktive kontrakter</div>
        ) : (
          state.contracts.map((c) => {
            const remaining = Math.max(0, Math.round((c.expiresAt - state.gameTime) / 1000));
            return (
              <div key={c.id} className="bg-amber-900/20 rounded px-2 py-1.5 mb-1">
                <div className="text-xs text-amber-100">
                  Lever <span className="text-amber-200 font-bold">{c.quantity}x {c.itemName}</span> til {c.targetCityName}
                </div>
                <div className="flex justify-between text-xs mt-0.5">
                  <span className="text-amber-200/50">{c.delivered}/{c.quantity} levert</span>
                  <span className="text-green-400">+{c.reward}d</span>
                  <span className="text-amber-200/40">{remaining}s igjen</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
