import { useState, useEffect } from "react";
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
import { FACTION_COLORS, FACTION_NAMES } from "../../game/data/factions";
import { ProgressBar } from "./ProgressBar";
import { FactionSystem } from "../../game/systems/FactionSystem";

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
  const canAccess = FactionSystem.canAccessPort(city.faction);

  function handleClose() {
    setState({ currentCity: null });
  }

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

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

  return (
    <div className="pointer-events-auto absolute top-4 right-4 bottom-20 w-[420px] animate-slide-in-right flex flex-col">
      <div className="game-panel panel-ornament rounded-lg flex flex-col h-full">
        {/* Header */}
        <div className="game-panel-header rounded-t-lg px-4 py-3 shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-[var(--gold-light)] text-lg font-semibold tracking-wide">
                {city.name}
              </h2>
              <div className="flex items-center gap-2 mt-0.5">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: factionColor, boxShadow: `0 0 6px ${factionColor}40` }}
                />
                <span className="text-xs font-medium" style={{ color: factionColor }}>
                  {factionName}
                </span>
                {rep > 0 && (
                  <span className="text-[var(--gold-dim)] text-xs">
                    {"★".repeat(Math.min(Math.floor(rep / 20), 5))}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={handleClose}
              className="text-[var(--text-secondary)] hover:text-[var(--gold-light)] text-xl leading-none transition-colors w-7 h-7 flex items-center justify-center rounded hover:bg-white/5"
              aria-label="Lukk"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Havnen stengt */}
        {!canAccess && (
          <div className="p-4 text-center text-red-400 text-xs font-body">
            Havnen er stengt for deg. Ditt rykte med {factionName} er for lavt.
          </div>
        )}

        {/* Tabs */}
        <div className="flex shrink-0 border-b border-[var(--border-wood)]">
          <button
            onClick={() => setActiveTab("handel")}
            className={`flex-1 py-2.5 text-sm font-medium transition-all ${
              activeTab === "handel"
                ? "text-[var(--gold-light)] border-b-2 border-[var(--gold)] bg-white/[0.03]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.02]"
            }`}
          >
            ⚓ Handel
          </button>
          <button
            onClick={() => setActiveTab("verft")}
            className={`flex-1 py-2.5 text-sm font-medium transition-all ${
              activeTab === "verft"
                ? "text-[var(--gold-light)] border-b-2 border-[var(--gold)] bg-white/[0.03]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.02]"
            }`}
          >
            🔨 Verft
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto game-scroll">
          {activeTab === "handel" ? (
            <TradeTab city={city} state={state} onBuy={handleBuy} onSell={handleSell} />
          ) : (
            <ShipyardTab state={state} onRepair={handleRepair} onUpgrade={handleUpgrade} />
          )}
        </div>
      </div>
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
  const cityContracts = state.contracts.filter((c) => c.targetCityId === state.currentCity);

  return (
    <div className="p-3 space-y-2">
      {/* Legend */}
      <div className="flex items-center gap-3 px-1 pb-1 text-xs text-[var(--text-secondary)]">
        <span><span className="text-emerald-400">▼</span> Produserer (billig)</span>
        <span><span className="text-red-400">▲</span> Etterspør (dyrt)</span>
      </div>

      {/* Item cards */}
      {ITEMS.map((item) => {
        const { buy, sell } = getCityPrice(city, item);
        const owned = state.cargo.find((c) => c.itemId === item.id)?.quantity || 0;
        const produces = city.produces.includes(item.id);
        const demands = city.demands.includes(item.id);
        const maxBuy = getMaxBuyQuantity(city, item);

        return (
          <div
            key={item.id}
            className="rounded-lg bg-white/[0.03] border border-white/[0.04] hover:bg-white/[0.05] transition-colors"
          >
            {/* Item header */}
            <div className="px-3 pt-2.5 pb-1.5 flex items-center justify-between">
              <Tooltip text={`${item.description} (vekt: ${item.weight})`}>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-sm font-medium ${
                      produces
                        ? "text-emerald-400"
                        : demands
                          ? "text-red-400"
                          : "text-[var(--text-primary)]"
                    }`}
                  >
                    {item.name}
                  </span>
                  {produces && <span className="text-emerald-400/50 text-xs">▼ Prod.</span>}
                  {demands && <span className="text-red-400/50 text-xs">▲ Ettersp.</span>}
                </div>
              </Tooltip>
              {owned > 0 && (
                <span className="text-[var(--gold-light)] text-xs font-mono">
                  {owned} ombord
                </span>
              )}
            </div>

            {/* Prices + Actions */}
            <div className="px-3 pb-2.5 flex items-center gap-3">
              {/* Buy section */}
              <div className="flex items-center gap-1.5">
                <span className="text-emerald-400/70 text-xs font-mono w-10 text-right">{buy}d</span>
                <div className="flex gap-0.5">
                  <button
                    onClick={() => onBuy(item.id, 1)}
                    disabled={maxBuy < 1}
                    className="game-btn game-btn-buy rounded px-1.5 py-1 text-xs"
                  >
                    +1
                  </button>
                  <button
                    onClick={() => onBuy(item.id, Math.min(5, maxBuy))}
                    disabled={maxBuy < 1}
                    className="game-btn game-btn-buy rounded px-1.5 py-1 text-xs"
                  >
                    +5
                  </button>
                  <button
                    onClick={() => onBuy(item.id, maxBuy)}
                    disabled={maxBuy < 1}
                    className="game-btn game-btn-buy rounded px-1.5 py-1 text-xs opacity-80"
                  >
                    Max
                  </button>
                </div>
              </div>

              {/* Divider */}
              <div className="w-px h-5 bg-[var(--border-wood)] opacity-40" />

              {/* Sell section */}
              <div className="flex items-center gap-1.5">
                <span className="text-red-400/70 text-xs font-mono w-10 text-right">{sell}d</span>
                <div className="flex gap-0.5">
                  <button
                    onClick={() => onSell(item.id, 1)}
                    disabled={owned <= 0}
                    className="game-btn game-btn-sell rounded px-1.5 py-1 text-xs"
                  >
                    -1
                  </button>
                  <button
                    onClick={() => onSell(item.id, owned)}
                    disabled={owned <= 0}
                    className="game-btn game-btn-sell rounded px-1.5 py-1 text-xs"
                  >
                    Alle
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Active contracts for this city */}
      {cityContracts.length > 0 && (
        <div className="mt-3">
          <div className="panel-divider mb-3" />
          <div className="text-xs text-[var(--text-secondary)] font-medium mb-2 px-1">
            📋 Kontrakter for denne byen
          </div>
          {cityContracts.map((c) => (
            <div
              key={c.id}
              className="rounded-lg bg-[var(--gold-dim)]/10 border border-[var(--gold-dim)]/20 px-3 py-2 mb-1.5"
            >
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-primary)]">
                  {c.itemName}: {c.delivered}/{c.quantity} levert
                </span>
                <span className="text-emerald-400 font-mono font-medium">+{c.reward}d</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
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
    <div className="p-3 space-y-4">
      {/* Repair Section */}
      <div>
        <div className="text-xs text-[var(--text-secondary)] font-medium mb-2 px-1 uppercase tracking-wider">
          🔧 Reparasjon
        </div>
        <div className="rounded-lg bg-white/[0.03] border border-white/[0.04] px-3 py-3 space-y-2">
          <ProgressBar
            value={state.shipHp}
            max={state.shipMaxHp}
            label="Skrog"
            invertThresholds
          />
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)] text-xs">
              {needsRepair
                ? `Kostnad: ~${repairCost}d`
                : "Skipet er i god stand"}
            </span>
            <button
              onClick={onRepair}
              disabled={!needsRepair || state.dukater < 1}
              className="game-btn game-btn-buy rounded-lg px-3 py-1.5 text-xs font-medium"
            >
              Reparer
            </button>
          </div>
        </div>
      </div>

      {/* Upgrades Section */}
      <div>
        <div className="text-xs text-[var(--text-secondary)] font-medium mb-2 px-1 uppercase tracking-wider">
          ⚙️ Oppgraderinger
        </div>
        <div className="space-y-2">
          {SHIP_UPGRADES.map((upgrade) => {
            const owned = state.upgrades.includes(upgrade.id);
            const canBuy = !owned && state.dukater >= upgrade.cost;
            const needsTier1 =
              (upgrade.id === "sail_2" && !state.upgrades.includes("sail_1")) ||
              (upgrade.id === "hull_2" && !state.upgrades.includes("hull_1")) ||
              (upgrade.id === "cargo_2" && !state.upgrades.includes("cargo_1"));
            const available = canBuy && !needsTier1;

            return (
              <div
                key={upgrade.id}
                className={`rounded-lg border px-3 py-2.5 transition-all ${
                  owned
                    ? "bg-emerald-900/10 border-emerald-800/20 opacity-60"
                    : "bg-white/[0.03] border-white/[0.04] hover:bg-white/[0.05]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="text-[var(--text-primary)] text-sm font-medium flex items-center gap-2">
                      {upgrade.name}
                      {owned && (
                        <span className="text-emerald-400 text-[10px] font-bold bg-emerald-900/30 px-1.5 py-0.5 rounded">
                          KJØPT
                        </span>
                      )}
                    </div>
                    <div className="text-[var(--text-secondary)] text-xs mt-0.5">
                      {upgrade.description}
                    </div>
                    {needsTier1 && !owned && (
                      <div className="text-[var(--gold-dim)] text-[10px] mt-1">
                        Krever forrige nivå
                      </div>
                    )}
                  </div>
                  {!owned && (
                    <button
                      onClick={() => onUpgrade(upgrade.id)}
                      disabled={!available}
                      className="game-btn game-btn-gold rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ml-3"
                    >
                      {upgrade.cost}d
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
