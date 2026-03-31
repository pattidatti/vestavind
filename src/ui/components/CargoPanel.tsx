import { useGameState } from "../hooks/useGameState";
import { getCargoWeight } from "../../game/GameState";
import { ITEMS } from "../../game/data/items";
import { SidePanel } from "./SidePanel";
import { ProgressBar } from "./ProgressBar";

interface CargoPanelProps {
  onClose: () => void;
}

export function CargoPanel({ onClose }: CargoPanelProps) {
  const state = useGameState();
  const cargoWeight = getCargoWeight();

  return (
    <SidePanel title="Lasterom" onClose={onClose} width="w-80">
      <div className="p-4 space-y-4">
        {/* Capacity overview */}
        <div className="px-1">
          <ProgressBar value={cargoWeight} max={state.cargoCapacity} label="Kapasitet" />
        </div>

        <div className="panel-divider" />

        {/* Cargo items */}
        {state.cargo.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-3xl mb-2 opacity-40">📦</div>
            <p className="text-[var(--text-secondary)] text-sm">Tomt lasterom</p>
            <p className="text-[var(--text-secondary)] text-xs mt-1 opacity-60">
              Besøk en by for å handle varer
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {state.cargo.map((c) => {
              const item = ITEMS.find((i) => i.id === c.itemId);
              if (!item) return null;
              const totalWeight = c.quantity * item.weight;
              return (
                <div
                  key={c.itemId}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-white/[0.03] border border-white/[0.04] hover:bg-white/[0.06] transition-colors"
                >
                  <div className="flex flex-col">
                    <span className="text-[var(--text-primary)] text-sm font-medium">
                      {item.name}
                    </span>
                    <span className="text-[var(--text-secondary)] text-xs">
                      Vekt: {totalWeight} ({item.weight} per stk)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[var(--gold-light)] font-mono text-sm font-semibold">
                      {c.quantity}
                    </span>
                    <span className="text-[var(--text-secondary)] text-xs ml-1">stk</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SidePanel>
  );
}
