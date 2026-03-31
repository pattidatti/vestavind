import { useGameState } from "../hooks/useGameState";
import { getCargoWeight } from "../../game/GameState";
import { CITIES } from "../../game/data/cities";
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

  return (
    <div className="pointer-events-none absolute inset-0 z-50">
      {/* Top bar */}
      <div className="pointer-events-auto absolute top-0 left-0 right-0 flex items-center justify-between px-4 py-2 bg-black/60 backdrop-blur-sm border-b border-amber-900/50 text-amber-200 font-mono text-sm">
        <div className="flex items-center gap-6">
          <Tooltip text="Valutaen din. Tjen mer ved handel!">
            <span className="tabular-nums">{state.dukater} dukater</span>
          </Tooltip>
          <Tooltip text="Lastvekt / kapasitet. Tyngre varer tar mer plass.">
            <BarIndicator
              value={cargoWeight}
              max={state.cargoCapacity}
              label="Last"
              thresholds={{ yellow: 60, red: 85 }}
            />
          </Tooltip>
          <Tooltip text="Skipets helse. Repareres i havn.">
            <HpBar hp={state.shipHp} maxHp={state.shipMaxHp} />
          </Tooltip>
        </div>
        <div className="flex items-center gap-4">
          <Tooltip text="Finn alle 10 byer for å bli Handelskeiser!">
            <span>
              Oppdaget: {state.discoveredCities.length}/{CITIES.length} byer
            </span>
          </Tooltip>
        </div>
      </div>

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

      {/* City info when nearby */}
      {currentCity && <TradePanel city={currentCity} />}

      {/* Controls hint */}
      <div className="pointer-events-auto absolute bottom-4 left-4 text-amber-200/50 font-mono text-xs">
        WASD/Piltaster: Seil | Scroll: Zoom | Klikk by: Handl
      </div>
    </div>
  );
}
