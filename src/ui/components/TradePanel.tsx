import type { CityData } from "../../game/data/cities";
import { ITEMS } from "../../game/data/items";
import {
  setState,
  getCityPrice,
  addCargo,
  removeCargo,
} from "../../game/GameState";
import { useGameState } from "../hooks/useGameState";

const FACTION_COLORS: Record<string, string> = {
  nordlys: "#7ec8e3",
  gullkysten: "#e4b45a",
  stormvokterne: "#a78bfa",
  jernflåten: "#ef4444",
};

const FACTION_NAMES: Record<string, string> = {
  nordlys: "Nordlysalliansen",
  gullkysten: "Gullkysten",
  stormvokterne: "Stormvokterne",
  jernflåten: "Jernflåten",
};

interface TradePanelProps {
  city: CityData;
}

export function TradePanel({ city }: TradePanelProps) {
  const state = useGameState();
  const factionColor = FACTION_COLORS[city.faction] || "#888";
  const factionName = FACTION_NAMES[city.faction] || city.faction;

  function handleBuy(itemId: string) {
    const item = ITEMS.find((i) => i.id === itemId)!;
    const { buy } = getCityPrice(city, item);
    if (state.dukater >= buy) {
      if (addCargo(itemId, 1)) {
        setState({ dukater: state.dukater - buy });
      }
    }
  }

  function handleSell(itemId: string) {
    const item = ITEMS.find((i) => i.id === itemId)!;
    const { sell } = getCityPrice(city, item);
    if (removeCargo(itemId, 1)) {
      setState({ dukater: state.dukater + sell });
    }
  }

  function handleClose() {
    setState({ currentCity: null });
  }

  return (
    <div className="pointer-events-auto absolute top-16 right-4 w-80 bg-gray-900/95 border border-amber-900/60 rounded-lg overflow-hidden font-mono text-sm shadow-2xl">
      {/* Header */}
      <div className="px-4 py-3 border-b border-amber-900/40 flex items-center justify-between">
        <div>
          <h2 className="text-amber-200 text-base font-bold">{city.name}</h2>
          <span className="text-xs" style={{ color: factionColor }}>
            {factionName}
          </span>
        </div>
        <button
          onClick={handleClose}
          className="text-amber-200/50 hover:text-amber-200 text-lg leading-none"
        >
          &times;
        </button>
      </div>

      {/* Items */}
      <div className="p-3">
        <table className="w-full">
          <thead>
            <tr className="text-amber-200/60 text-xs">
              <th className="text-left pb-2">Vare</th>
              <th className="text-right pb-2">Kjøp</th>
              <th className="text-right pb-2">Selg</th>
              <th className="text-right pb-2">Har</th>
              <th className="pb-2"></th>
            </tr>
          </thead>
          <tbody>
            {ITEMS.map((item) => {
              const { buy, sell } = getCityPrice(city, item);
              const owned =
                state.cargo.find((c) => c.itemId === item.id)?.quantity || 0;
              const produces = city.produces.includes(item.id);
              const demands = city.demands.includes(item.id);

              return (
                <tr
                  key={item.id}
                  className="border-t border-amber-900/20 text-amber-100"
                >
                  <td className="py-1.5 text-left">
                    <span
                      className={
                        produces
                          ? "text-green-400"
                          : demands
                            ? "text-red-400"
                            : ""
                      }
                    >
                      {item.name}
                    </span>
                  </td>
                  <td className="py-1.5 text-right">{buy}d</td>
                  <td className="py-1.5 text-right">{sell}d</td>
                  <td className="py-1.5 text-right">{owned}</td>
                  <td className="py-1.5 text-right space-x-1">
                    <button
                      onClick={() => handleBuy(item.id)}
                      disabled={state.dukater < buy}
                      className="px-1.5 py-0.5 bg-green-900/60 hover:bg-green-800/80 disabled:opacity-30 text-green-300 rounded text-xs"
                    >
                      +
                    </button>
                    <button
                      onClick={() => handleSell(item.id)}
                      disabled={owned <= 0}
                      className="px-1.5 py-0.5 bg-red-900/60 hover:bg-red-800/80 disabled:opacity-30 text-red-300 rounded text-xs"
                    >
                      -
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="px-4 py-2 border-t border-amber-900/40 text-xs text-amber-200/40">
        <span className="text-green-400">Produserer</span> /{" "}
        <span className="text-red-400">Etterspør</span>
      </div>
    </div>
  );
}
