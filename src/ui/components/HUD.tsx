import { useGameState } from "../hooks/useGameState";
import { getCargoWeight } from "../../game/GameState";
import { CITIES } from "../../game/data/cities";
import { TradePanel } from "./TradePanel";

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
          <span title="Dukater">
            {state.dukater} dukater
          </span>
          <span title="Last">
            {cargoWeight}/{state.cargoCapacity} last
          </span>
          <span title="Skipstilstand">
            {state.shipHp}/{state.shipMaxHp} HP
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span>
            Oppdaget: {state.discoveredCities.length}/{CITIES.length} byer
          </span>
        </div>
      </div>

      {/* City info when nearby */}
      {currentCity && (
        <TradePanel city={currentCity} />
      )}

      {/* Controls hint */}
      <div className="pointer-events-auto absolute bottom-4 left-4 text-amber-200/50 font-mono text-xs">
        WASD/Piltaster: Seil | Scroll: Zoom | Klikk by: Handl
      </div>
    </div>
  );
}
