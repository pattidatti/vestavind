import { useGameState } from "../hooks/useGameState";
import { BUILDING_TYPES, getBuildingType } from "../../game/data/buildings";
import { ColonySystem } from "../../game/systems/ColonySystem";
import { setState } from "../../game/GameState";

// Singleton for building — WorldScene creates the real one, but we need a ref for UI
const uiColonySystem = new ColonySystem();

export function ColonyPanel() {
  const state = useGameState();

  if (!state.currentOutpost) return null;

  const outpost = state.outposts.find((o) => o.id === state.currentOutpost);
  if (!outpost) return null;

  const totalAssigned = state.outposts.reduce((s, o) => s + o.assignedCrew, 0);
  const availableCrew = state.crew.length - totalAssigned;

  // Calculate crew needed for current buildings
  let crewNeeded = 0;
  for (const b of outpost.buildings) {
    const bt = getBuildingType(b.buildingId);
    if (bt) crewNeeded += bt.crewRequired;
  }
  const operational = outpost.assignedCrew >= crewNeeded;

  function handleBuild(buildingId: string) {
    uiColonySystem.buildBuilding(outpost!.id, buildingId);
  }

  function handleClose() {
    setState({ currentOutpost: null });
  }

  function handleAssign(delta: number) {
    ColonySystem.assignCrew(outpost!.id, delta);
  }

  return (
    <div className="pointer-events-auto absolute top-16 right-4 w-80 bg-gray-900/95 border border-green-900/60 rounded-lg overflow-hidden font-mono text-sm shadow-2xl max-h-[80vh] flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-green-900/40 flex items-center justify-between">
        <div>
          <h2 className="text-green-200 text-base font-bold">{outpost.name}</h2>
          <p className="text-green-200/50 text-xs">
            Mannskap: {outpost.assignedCrew}/{crewNeeded} (trengs)
            {!operational && (
              <span className="text-red-400 ml-1">— Trenger mer!</span>
            )}
          </p>
        </div>
        <button
          onClick={handleClose}
          className="text-green-200/50 hover:text-green-200 text-lg leading-none"
        >
          &times;
        </button>
      </div>

      {/* Crew assignment */}
      <div className="px-4 py-2 border-b border-green-900/30 flex items-center justify-between">
        <span className="text-green-200/60 text-xs">
          Tildelt mannskap: {outpost.assignedCrew} (ledig: {availableCrew})
        </span>
        <div className="flex gap-1">
          <button
            onClick={() => handleAssign(-1)}
            disabled={outpost.assignedCrew <= 0}
            className="px-2 py-0.5 bg-red-900/50 hover:bg-red-800/70 disabled:opacity-30 text-red-200 rounded text-xs"
          >
            -
          </button>
          <button
            onClick={() => handleAssign(1)}
            disabled={availableCrew <= 0}
            className="px-2 py-0.5 bg-green-900/50 hover:bg-green-800/70 disabled:opacity-30 text-green-200 rounded text-xs"
          >
            +
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Existing buildings */}
        {outpost.buildings.length > 0 && (
          <div className="p-3 border-b border-green-900/30">
            <p className="text-green-200/60 text-xs font-bold mb-2">
              Bygninger
            </p>
            {outpost.buildings.map((b, i) => {
              const bt = getBuildingType(b.buildingId);
              if (!bt) return null;
              const pct = Math.min(
                100,
                Math.round((b.productionTimer / bt.productionTime) * 100)
              );
              return (
                <div key={i} className="py-1.5 border-t border-green-900/20">
                  <div className="flex justify-between text-green-100 text-xs">
                    <span className="font-bold">{bt.name}</span>
                    <span className="text-green-200/50">
                      → {bt.produces}
                    </span>
                  </div>
                  {/* Progress bar */}
                  <div className="w-full h-1.5 bg-gray-800 rounded mt-1 overflow-hidden">
                    <div
                      className="h-full bg-green-600 transition-all"
                      style={{ width: `${operational ? pct : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Build new */}
        <div className="p-3">
          <p className="text-green-200/60 text-xs font-bold mb-2">
            Bygg ny bygning
          </p>
          {BUILDING_TYPES.map((bt) => {
            const canAfford =
              state.dukater >= bt.costDukater &&
              bt.costMaterials.every((m) => {
                const has = state.cargo.find((c) => c.itemId === m.itemId);
                return has && has.quantity >= m.quantity;
              });

            const matText = bt.costMaterials
              .map((m) => `${m.quantity} ${m.itemId}`)
              .join(", ");

            return (
              <div
                key={bt.id}
                className="py-1.5 border-t border-green-900/20 flex items-center justify-between"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-green-100 text-xs font-bold">
                    {bt.name}
                    <span className="text-green-200/40 font-normal ml-1">
                      ({bt.crewRequired} mann)
                    </span>
                  </p>
                  <p className="text-green-200/40 text-[10px] truncate">
                    {bt.costDukater}d + {matText}
                  </p>
                </div>
                <button
                  onClick={() => handleBuild(bt.id)}
                  disabled={!canAfford}
                  className="ml-2 px-2 py-1 bg-green-900/50 hover:bg-green-800/70 disabled:opacity-30 text-green-200 rounded text-xs whitespace-nowrap"
                >
                  Bygg
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
