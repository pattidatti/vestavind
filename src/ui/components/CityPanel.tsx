import { useState, useEffect } from "react";
import { useGameState } from "../hooks/useGameState";
import { ITEMS } from "../../game/data/items";
import { getBuildingType } from "../../game/data/buildings";
import {
  setState,
  getCityStorageCapacity,
  getCityStorageUsed,
  buildInCity,
  upgradeBuilding,
  loadFromCity,
  unloadToCity,
  getAvailableBuildings,
  getCargoWeight,
  addFloatingText,
} from "../../game/GameState";
import type { PlayerCity } from "../../game/GameState";
import { ProgressBar } from "./ProgressBar";
import { Tooltip } from "./Tooltip";

type Tab = "bygninger" | "lager";

interface CityPanelProps {
  city: PlayerCity;
}

export function CityPanel({ city }: CityPanelProps) {
  const state = useGameState();
  const [activeTab, setActiveTab] = useState<Tab>("bygninger");

  const storageCap = getCityStorageCapacity(city);
  const storageUsed = getCityStorageUsed(city);
  const availableBuildings = getAvailableBuildings(city);

  function handleClose() {
    setState({ currentPlayerCity: null });
  }

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  function handleBuild(buildingId: string) {
    buildInCity(city.id, buildingId);
  }

  function handleUpgrade(index: number) {
    upgradeBuilding(city.id, index);
  }

  function handleLoad(itemId: string, qty: number) {
    if (loadFromCity(city.id, itemId, qty)) {
      const item = ITEMS.find((i) => i.id === itemId);
      addFloatingText(`+${qty} ${item?.name || itemId}`, "green");
    }
  }

  function handleUnload(itemId: string, qty: number) {
    if (unloadToCity(city.id, itemId, qty)) {
      const item = ITEMS.find((i) => i.id === itemId);
      addFloatingText(`-${qty} ${item?.name || itemId}`, "red");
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
                  style={{ backgroundColor: "#44ddff", boxShadow: "0 0 6px rgba(68,221,255,0.4)" }}
                />
                <span className="text-xs font-medium text-[#44ddff]">
                  Din by
                </span>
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

          {/* Storage bar */}
          <div className="mt-2">
            <ProgressBar
              value={storageUsed}
              max={storageCap}
              label={`Lager ${storageUsed}/${storageCap}`}
              size="sm"
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex shrink-0 border-b border-[var(--border-wood)]">
          <button
            onClick={() => setActiveTab("bygninger")}
            className={`flex-1 py-2.5 text-sm font-medium transition-all ${
              activeTab === "bygninger"
                ? "text-[var(--gold-light)] border-b-2 border-[var(--gold)] bg-white/[0.03]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.02]"
            }`}
          >
            Bygninger
          </button>
          <button
            onClick={() => setActiveTab("lager")}
            className={`flex-1 py-2.5 text-sm font-medium transition-all ${
              activeTab === "lager"
                ? "text-[var(--gold-light)] border-b-2 border-[var(--gold)] bg-white/[0.03]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.02]"
            }`}
          >
            Lager & Last
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {activeTab === "bygninger" && (
            <BuildingsTab
              city={city}
              availableBuildings={availableBuildings}
              onBuild={handleBuild}
              onUpgrade={handleUpgrade}
              dukater={state.dukater}
            />
          )}
          {activeTab === "lager" && (
            <StorageTab
              city={city}
              storageCap={storageCap}
              storageUsed={storageUsed}
              onLoad={handleLoad}
              onUnload={handleUnload}
              cargo={state.cargo}
              cargoWeight={getCargoWeight()}
              cargoCapacity={state.cargoCapacity}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function BuildingsTab({
  city,
  availableBuildings,
  onBuild,
  onUpgrade,
  dukater,
}: {
  city: PlayerCity;
  availableBuildings: ReturnType<typeof getAvailableBuildings>;
  onBuild: (id: string) => void;
  onUpgrade: (index: number) => void;
  dukater: number;
}) {
  return (
    <div className="p-3 space-y-3">
      {/* Existing buildings */}
      {city.buildings.length > 0 && (
        <div>
          <p className="text-[var(--text-secondary)] text-xs font-display tracking-wider uppercase mb-2">
            Aktive bygninger
          </p>
          <div className="space-y-2">
            {city.buildings.map((b, i) => {
              const bt = getBuildingType(b.buildingId);
              if (!bt) return null;

              const levelData = bt.levels[Math.max(0, b.level - 1)];
              if (!levelData) return null;
              const canUpgrade = b.level < bt.levels.length;
              const nextLevelData = canUpgrade ? bt.levels[b.level] : null;

              // Production progress (accumulator goes 0 to 1)
              const progressPct = bt.produces
                ? Math.min(100, Math.round(b.productionAccumulator * 100))
                : 0;

              // Effect description for utility buildings
              let effectText = "";
              if (bt.effect === "storage" && bt.effectPerLevel) {
                effectText = `+${bt.effectPerLevel[b.level - 1]} lagerplass`;
              } else if (bt.effect === "trade_bonus" && bt.effectPerLevel) {
                effectText = `+${bt.effectPerLevel[b.level - 1]}% handelspris`;
              }

              // Can afford upgrade?
              let canAffordUpgrade = false;
              if (nextLevelData) {
                canAffordUpgrade =
                  dukater >= nextLevelData.costDukater &&
                  nextLevelData.costMaterials.every(
                    (m) => (city.storage[m.itemId] || 0) >= m.quantity
                  );
              }

              return (
                <div
                  key={i}
                  className="bg-white/[0.03] border border-[var(--border-wood)]/40 rounded-lg p-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{bt.icon}</span>
                      <div>
                        <span className="text-[var(--text-primary)] text-sm font-medium">
                          {bt.name}
                        </span>
                        <span className="text-[var(--gold-dim)] text-xs ml-1.5">
                          Lv.{b.level}
                        </span>
                      </div>
                    </div>
                    {canUpgrade && nextLevelData && (
                      <Tooltip
                        text={`Oppgrader: ${nextLevelData.costDukater}d + ${nextLevelData.costMaterials.map((m) => `${m.quantity} ${m.itemId}`).join(", ")}`}
                      >
                        <button
                          onClick={() => onUpgrade(i)}
                          disabled={!canAffordUpgrade}
                          className="px-2.5 py-1 text-xs font-medium rounded transition-all
                            bg-[var(--gold-dim)]/20 border border-[var(--border-brass)]/40
                            hover:bg-[var(--gold-dim)]/30 hover:border-[var(--border-brass)]/60
                            disabled:opacity-30 disabled:cursor-not-allowed
                            text-[var(--gold-light)]"
                        >
                          Oppgrader
                        </button>
                      </Tooltip>
                    )}
                  </div>

                  {/* Production info */}
                  {bt.produces && levelData && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>
                          {ITEMS.find((i) => i.id === bt.produces)?.name || bt.produces}
                        </span>
                        <span>
                          {(levelData.productionRate * 60).toFixed(1)}/min
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[var(--bg-deep)] rounded mt-1 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[var(--gold-dim)] to-[var(--gold)] transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Effect info for utility buildings */}
                  {effectText && (
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                      {effectText}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Build new */}
      {availableBuildings.length > 0 && (
        <div>
          <p className="text-[var(--text-secondary)] text-xs font-display tracking-wider uppercase mb-2">
            Bygg ny
          </p>
          <div className="space-y-1.5">
            {availableBuildings.map((bt) => {
              const levelData = bt.levels[0];
              if (!levelData) return null;

              const canAfford =
                dukater >= levelData.costDukater &&
                levelData.costMaterials.every(
                  (m) => (city.storage[m.itemId] || 0) >= m.quantity
                );

              const matText = levelData.costMaterials
                .map((m) => {
                  const has = city.storage[m.itemId] || 0;
                  const enough = has >= m.quantity;
                  return `${m.quantity} ${m.itemId}${enough ? "" : ` (${has})`}`;
                })
                .join(", ");

              return (
                <div
                  key={bt.id}
                  className="flex items-center justify-between py-2 px-3 rounded-lg border border-[var(--border-wood)]/20 hover:border-[var(--border-wood)]/40 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="text-base">{bt.icon}</span>
                    <div className="min-w-0">
                      <p className="text-[var(--text-primary)] text-sm font-medium">
                        {bt.name}
                      </p>
                      <p className="text-[var(--text-secondary)] text-[10px] truncate">
                        {levelData.costDukater}d + {matText}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => onBuild(bt.id)}
                    disabled={!canAfford}
                    className="ml-2 px-3 py-1.5 text-xs font-medium rounded transition-all
                      bg-[var(--gold-dim)]/15 border border-[var(--border-brass)]/30
                      hover:bg-[var(--gold-dim)]/25 hover:border-[var(--border-brass)]/50
                      disabled:opacity-30 disabled:cursor-not-allowed
                      text-[var(--gold-light)]"
                  >
                    Bygg
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function StorageTab({
  city,
  storageCap,
  storageUsed,
  onLoad,
  onUnload,
  cargo,
  cargoWeight,
  cargoCapacity,
}: {
  city: PlayerCity;
  storageCap: number;
  storageUsed: number;
  onLoad: (itemId: string, qty: number) => void;
  onUnload: (itemId: string, qty: number) => void;
  cargo: { itemId: string; quantity: number }[];
  cargoWeight: number;
  cargoCapacity: number;
}) {
  return (
    <div className="p-3 space-y-4">
      {/* City storage */}
      <div>
        <p className="text-[var(--text-secondary)] text-xs font-display tracking-wider uppercase mb-2">
          Bylager ({storageUsed}/{storageCap})
        </p>
        {ITEMS.map((item) => {
          const qty = city.storage[item.id] || 0;
          const cargoQty = cargo.find((c) => c.itemId === item.id)?.quantity || 0;
          const freeCargoSpace = Math.floor((cargoCapacity - cargoWeight) / item.weight);

          return (
            <div
              key={item.id}
              className="flex items-center justify-between py-2 border-b border-[var(--border-wood)]/20 last:border-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-[var(--text-primary)] text-sm font-medium w-16">
                  {item.name}
                </span>
                <span className="text-[var(--gold-light)] text-sm font-mono tabular-nums w-8 text-right">
                  {qty}
                </span>
              </div>

              <div className="flex items-center gap-1">
                {/* Load to ship */}
                <Tooltip text={`Last ${item.name} på skipet`}>
                  <button
                    onClick={() => onLoad(item.id, 1)}
                    disabled={qty <= 0 || freeCargoSpace <= 0}
                    className="px-1.5 py-0.5 text-[10px] rounded transition-all
                      bg-emerald-900/30 border border-emerald-700/30
                      hover:bg-emerald-900/50
                      disabled:opacity-20 disabled:cursor-not-allowed
                      text-emerald-300"
                  >
                    +1
                  </button>
                </Tooltip>
                <Tooltip text={`Last alt ${item.name} på skipet`}>
                  <button
                    onClick={() => onLoad(item.id, qty)}
                    disabled={qty <= 0 || freeCargoSpace <= 0}
                    className="px-1.5 py-0.5 text-[10px] rounded transition-all
                      bg-emerald-900/30 border border-emerald-700/30
                      hover:bg-emerald-900/50
                      disabled:opacity-20 disabled:cursor-not-allowed
                      text-emerald-300"
                  >
                    Alt
                  </button>
                </Tooltip>

                <span className="text-[var(--text-secondary)] text-[10px] mx-1">|</span>

                {/* Unload from ship */}
                <Tooltip text={`Loss ${item.name} til bylager`}>
                  <button
                    onClick={() => onUnload(item.id, 1)}
                    disabled={cargoQty <= 0 || storageUsed >= storageCap}
                    className="px-1.5 py-0.5 text-[10px] rounded transition-all
                      bg-amber-900/30 border border-amber-700/30
                      hover:bg-amber-900/50
                      disabled:opacity-20 disabled:cursor-not-allowed
                      text-amber-300"
                  >
                    -1
                  </button>
                </Tooltip>
                <Tooltip text={`Loss alt ${item.name} til bylager`}>
                  <button
                    onClick={() => onUnload(item.id, cargoQty)}
                    disabled={cargoQty <= 0 || storageUsed >= storageCap}
                    className="px-1.5 py-0.5 text-[10px] rounded transition-all
                      bg-amber-900/30 border border-amber-700/30
                      hover:bg-amber-900/50
                      disabled:opacity-20 disabled:cursor-not-allowed
                      text-amber-300"
                  >
                    Alt
                  </button>
                </Tooltip>
              </div>
            </div>
          );
        })}
      </div>

      {/* Ship cargo summary */}
      <div>
        <p className="text-[var(--text-secondary)] text-xs font-display tracking-wider uppercase mb-1">
          Skip ({cargoWeight}/{cargoCapacity})
        </p>
        <div className="text-xs text-[var(--text-secondary)]">
          {cargo.length === 0 ? (
            <span className="italic">Tomt lasterom</span>
          ) : (
            cargo.map((c) => {
              const item = ITEMS.find((i) => i.id === c.itemId);
              return (
                <span key={c.itemId} className="inline-block mr-3">
                  {item?.name || c.itemId}: <span className="text-[var(--gold-light)]">{c.quantity}</span>
                </span>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
