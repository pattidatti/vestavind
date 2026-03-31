import { useState } from "react";
import type { CityData } from "../../game/data/cities";
import { ITEMS } from "../../game/data/items";
import {
  setState,
  getState,
  getCityPrice,
  addCargo,
  removeCargo,
  addFloatingText,
  addNotification,
  addTradeLogEntry,
  addFactionReputation,
  checkContracts,
  repairShip,
  purchaseUpgrade,
  getMaxBuyQuantity,
  SHIP_UPGRADES,
} from "../../game/GameState";
import { useGameState } from "../hooks/useGameState";
import { Tooltip } from "./Tooltip";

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

type Tab = "handel" | "verft";

interface TradePanelProps {
  city: CityData;
}

export function TradePanel({ city }: TradePanelProps) {
  const state = useGameState();
  const [activeTab, setActiveTab] = useState<Tab>("handel");
  const factionColor = FACTION_COLORS[city.faction] || "#888";
  const factionName = FACTION_NAMES[city.faction] || city.faction;
  const rep = state.factionReputation[city.faction] || 0;

  function handleBuy(itemId: string, qty: number) {
    const item = ITEMS.find((i) => i.id === itemId)!;
    const { buy } = getCityPrice(city, item);
    const totalCost = buy * qty;
    if (state.dukater >= totalCost) {
      if (addCargo(itemId, qty)) {
        setState({ dukater: getState().dukater - totalCost });
        addFloatingText(`-${totalCost}d`, "red");
        addTradeLogEntry({
          itemName: item.name,
          cityName: city.name,
          type: "buy",
          price: buy,
          quantity: qty,
        });
        addFactionReputation(city.faction, qty);
      } else {
        addNotification("Lasten er full!", "warning");
      }
    }
  }

  function handleSell(itemId: string, qty: number) {
    const item = ITEMS.find((i) => i.id === itemId)!;
    const { sell } = getCityPrice(city, item);
    const totalRevenue = sell * qty;
    if (removeCargo(itemId, qty)) {
      setState({ dukater: getState().dukater + totalRevenue });
      addFloatingText(`+${totalRevenue}d`, "green");
      addTradeLogEntry({
        itemName: item.name,
        cityName: city.name,
        type: "sell",
        price: sell,
        quantity: qty,
      });
      addFactionReputation(city.faction, qty);
      checkContracts(city.id, itemId, qty);
    }
  }

  function handleRepair() {
    const result = repairShip();
    if (result) {
      addFloatingText(`-${result.cost}d`, "red");
      addNotification(`Reparerte ${result.repaired} HP`, "success");
    }
  }

  function handleUpgrade(upgradeId: string) {
    if (purchaseUpgrade(upgradeId)) {
      const upgrade = SHIP_UPGRADES.find((u) => u.id === upgradeId)!;
      addNotification(`Oppgradert: ${upgrade.name}!`, "success");
      addFloatingText(`-${upgrade.cost}d`, "red");
    }
  }

  function handleClose() {
    setState({ currentCity: null });
  }

  return (
    <div className="pointer-events-auto absolute top-16 right-4 w-96 bg-gray-900/95 border border-amber-900/60 rounded-lg overflow-hidden font-mono text-sm shadow-2xl max-h-[calc(100vh-5rem)] overflow-y-auto">
      {/* Header */}
      <div className="px-4 py-3 border-b border-amber-900/40 flex items-center justify-between">
        <div>
          <h2 className="text-amber-200 text-base font-bold">{city.name}</h2>
          <span className="text-xs" style={{ color: factionColor }}>
            {factionName}
            {rep > 0 && <span className="ml-1 text-amber-200/50">★{rep}</span>}
          </span>
        </div>
        <button
          onClick={handleClose}
          className="text-amber-200/50 hover:text-amber-200 text-lg leading-none"
        >
          &times;
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-amber-900/40">
        <button
          onClick={() => setActiveTab("handel")}
          className={`flex-1 py-2 text-xs ${activeTab === "handel" ? "text-amber-200 border-b-2 border-amber-400" : "text-amber-200/40 hover:text-amber-200/70"}`}
        >
          Handel
        </button>
        <button
          onClick={() => setActiveTab("verft")}
          className={`flex-1 py-2 text-xs ${activeTab === "verft" ? "text-amber-200 border-b-2 border-amber-400" : "text-amber-200/40 hover:text-amber-200/70"}`}
        >
          Verft
        </button>
      </div>

      {activeTab === "handel" ? (
        <TradeTab city={city} state={state} onBuy={handleBuy} onSell={handleSell} />
      ) : (
        <ShipyardTab state={state} onRepair={handleRepair} onUpgrade={handleUpgrade} />
      )}
    </div>
  );
}

function TradeTab({
  city,
  state,
  onBuy,
  onSell,
}: {
  city: CityData;
  state: ReturnType<typeof useGameState>;
  onBuy: (itemId: string, qty: number) => void;
  onSell: (itemId: string, qty: number) => void;
}) {
  return (
    <>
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
              const maxBuy = getMaxBuyQuantity(city, item);

              return (
                <tr
                  key={item.id}
                  className="border-t border-amber-900/20 text-amber-100"
                >
                  <td className="py-1.5 text-left">
                    <Tooltip text={`${item.description} (vekt: ${item.weight})`}>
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
                        {produces && <span className="ml-1 text-xs text-green-400/60">↓</span>}
                        {demands && <span className="ml-1 text-xs text-red-400/60">↑</span>}
                      </span>
                    </Tooltip>
                  </td>
                  <td className="py-1.5 text-right">{buy}d</td>
                  <td className="py-1.5 text-right">{sell}d</td>
                  <td className="py-1.5 text-right">{owned}</td>
                  <td className="py-1.5 text-right">
                    <div className="flex gap-0.5 justify-end">
                      <button
                        onClick={() => onBuy(item.id, 1)}
                        disabled={maxBuy < 1}
                        className="px-1 py-0.5 bg-green-900/60 hover:bg-green-800/80 disabled:opacity-30 text-green-300 rounded text-xs"
                        title="Kjøp 1"
                      >
                        +1
                      </button>
                      <button
                        onClick={() => onBuy(item.id, 5)}
                        disabled={maxBuy < 1}
                        className="px-1 py-0.5 bg-green-900/60 hover:bg-green-800/80 disabled:opacity-30 text-green-300 rounded text-xs"
                        title="Kjøp 5"
                      >
                        +5
                      </button>
                      <button
                        onClick={() => onBuy(item.id, maxBuy)}
                        disabled={maxBuy < 1}
                        className="px-1 py-0.5 bg-green-900/40 hover:bg-green-800/80 disabled:opacity-30 text-green-300 rounded text-xs"
                        title="Kjøp maks"
                      >
                        Max
                      </button>
                      <button
                        onClick={() => onSell(item.id, 1)}
                        disabled={owned <= 0}
                        className="px-1 py-0.5 bg-red-900/60 hover:bg-red-800/80 disabled:opacity-30 text-red-300 rounded text-xs ml-1"
                        title="Selg 1"
                      >
                        -1
                      </button>
                      <button
                        onClick={() => onSell(item.id, owned)}
                        disabled={owned <= 0}
                        className="px-1 py-0.5 bg-red-900/40 hover:bg-red-800/80 disabled:opacity-30 text-red-300 rounded text-xs"
                        title="Selg alle"
                      >
                        Alle
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Active contracts for this city */}
      {state.contracts.filter((c) => c.targetCityId === state.currentCity).length > 0 && (
        <div className="px-3 pb-2">
          <div className="text-xs text-amber-200/60 mb-1">Aktive kontrakter her:</div>
          {state.contracts
            .filter((c) => c.targetCityId === state.currentCity)
            .map((c) => (
              <div key={c.id} className="text-xs text-amber-100 bg-amber-900/20 rounded px-2 py-1 mb-1">
                {c.itemName}: {c.delivered}/{c.quantity} levert — bonus: {c.reward}d
              </div>
            ))}
        </div>
      )}

      {/* Legend */}
      <div className="px-4 py-2 border-t border-amber-900/40 text-xs text-amber-200/40">
        <span className="text-green-400">↓ Produserer</span> /{" "}
        <span className="text-red-400">↑ Etterspør</span> |{" "}
        Kjøp billig (↓), selg dyrt (↑)
      </div>
    </>
  );
}

function ShipyardTab({
  state,
  onRepair,
  onUpgrade,
}: {
  state: ReturnType<typeof useGameState>;
  onRepair: () => void;
  onUpgrade: (id: string) => void;
}) {
  const needsRepair = state.shipHp < state.shipMaxHp;
  const repairCost = state.shipMaxHp - state.shipHp;

  return (
    <div className="p-3 space-y-3">
      {/* Repair */}
      <div>
        <div className="text-xs text-amber-200/60 mb-1">Reparasjon</div>
        <div className="flex items-center justify-between bg-amber-900/20 rounded px-3 py-2">
          <span className="text-amber-100 text-xs">
            HP: {state.shipHp}/{state.shipMaxHp}
            {needsRepair && <span className="text-red-400 ml-1">(~{repairCost}d)</span>}
          </span>
          <button
            onClick={onRepair}
            disabled={!needsRepair || state.dukater < 1}
            className="px-2 py-1 bg-green-900/60 hover:bg-green-800/80 disabled:opacity-30 text-green-300 rounded text-xs"
          >
            Reparer
          </button>
        </div>
      </div>

      {/* Upgrades */}
      <div>
        <div className="text-xs text-amber-200/60 mb-1">Oppgraderinger</div>
        <div className="space-y-1">
          {SHIP_UPGRADES.map((upgrade) => {
            const owned = state.upgrades.includes(upgrade.id);
            const canBuy = !owned && state.dukater >= upgrade.cost;
            // Check prerequisites
            const needsTier1 =
              (upgrade.id === "sail_2" && !state.upgrades.includes("sail_1")) ||
              (upgrade.id === "hull_2" && !state.upgrades.includes("hull_1")) ||
              (upgrade.id === "cargo_2" && !state.upgrades.includes("cargo_1"));
            const available = canBuy && !needsTier1;

            return (
              <div
                key={upgrade.id}
                className={`flex items-center justify-between bg-amber-900/20 rounded px-3 py-2 ${owned ? "opacity-50" : ""}`}
              >
                <div>
                  <div className="text-amber-100 text-xs">{upgrade.name}</div>
                  <div className="text-amber-200/40 text-xs">{upgrade.description}</div>
                </div>
                {owned ? (
                  <span className="text-green-400 text-xs">Kjøpt</span>
                ) : (
                  <button
                    onClick={() => onUpgrade(upgrade.id)}
                    disabled={!available}
                    className="px-2 py-1 bg-amber-900/60 hover:bg-amber-800/80 disabled:opacity-30 text-amber-200 rounded text-xs whitespace-nowrap"
                  >
                    {upgrade.cost}d
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
