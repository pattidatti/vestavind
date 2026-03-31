import { useGameState } from "../hooks/useGameState";
import { CITIES } from "../../game/data/cities";
import { ITEMS } from "../../game/data/items";
import { getCityPrice } from "../../game/GameState";
import { FACTION_COLORS, FACTION_NAMES } from "../../game/data/factions";
import { SidePanel } from "./SidePanel";

interface CityMapPanelProps {
  onClose: () => void;
}

export function CityMapPanel({ onClose }: CityMapPanelProps) {
  const state = useGameState();
  const discovered = CITIES.filter((c) => state.discoveredCities.includes(c.id));

  return (
    <SidePanel title={`Oppdagede byer (${discovered.length}/${CITIES.length})`} onClose={onClose}>
      <div className="p-4 space-y-2">
        {discovered.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-3xl mb-2 opacity-40">🏘️</div>
            <p className="text-[var(--text-secondary)] text-sm">Ingen byer oppdaget ennå</p>
            <p className="text-[var(--text-secondary)] text-xs mt-1 opacity-60">
              Utforsk verden for å finne byer
            </p>
          </div>
        ) : (
          discovered.map((city) => {
            const factionColor = FACTION_COLORS[city.faction] || "#888";
            const factionName = FACTION_NAMES[city.faction] || city.faction;

            return (
              <div
                key={city.id}
                className="rounded-lg bg-white/[0.03] border border-white/[0.04] hover:bg-white/[0.06] transition-colors overflow-hidden"
              >
                {/* City header with faction color accent */}
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: factionColor, boxShadow: `0 0 6px ${factionColor}40` }}
                    />
                    <span className="text-[var(--text-primary)] text-sm font-display font-semibold">
                      {city.name}
                    </span>
                  </div>
                  <span className="text-xs font-medium" style={{ color: factionColor }}>
                    {factionName}
                  </span>
                </div>

                {/* Trade info */}
                <div className="px-3 pb-2.5 flex gap-4">
                  <div className="text-xs">
                    <span className="text-emerald-500/60 mr-1">▼</span>
                    <span className="text-emerald-400/90">
                      {city.produces.map((id) => ITEMS.find((i) => i.id === id)?.name).join(", ")}
                    </span>
                  </div>
                  <div className="text-xs">
                    <span className="text-red-400/60 mr-1">▲</span>
                    <span className="text-red-400/90">
                      {city.demands.map((id) => ITEMS.find((i) => i.id === id)?.name).join(", ")}
                    </span>
                  </div>
                </div>

                {/* Best deal hint */}
                <BestDealHint city={city} cargo={state.cargo} />
              </div>
            );
          })
        )}
      </div>
    </SidePanel>
  );
}

function BestDealHint({
  city,
  cargo,
}: {
  city: (typeof CITIES)[number];
  cargo: ReturnType<typeof useGameState>["cargo"];
}) {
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

  if (bestProfit <= 0) return null;

  return (
    <div className="px-3 pb-2 text-xs text-[var(--gold-dim)]">
      💰 Selg {bestItem} her: ~{bestProfit}d
    </div>
  );
}
