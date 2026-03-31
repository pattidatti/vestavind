import { useGameState } from "../hooks/useGameState";
import { SidePanel } from "./SidePanel";

interface ContractsPanelProps {
  onClose: () => void;
}

export function ContractsPanel({ onClose }: ContractsPanelProps) {
  const state = useGameState();

  return (
    <SidePanel title="Kontrakter" onClose={onClose} width="w-80">
      <div className="p-4">
        {state.contracts.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-3xl mb-2 opacity-40">📋</div>
            <p className="text-[var(--text-secondary)] text-sm">Ingen aktive kontrakter</p>
            <p className="text-[var(--text-secondary)] text-xs mt-1 opacity-60">
              Oppdrag dukker opp når du oppdager byer
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {state.contracts.map((c) => {
              const remaining = Math.max(0, Math.round((c.expiresAt - state.gameTime) / 1000));
              const progress = Math.min((c.delivered / c.quantity) * 100, 100);
              const isUrgent = remaining < 60;

              return (
                <div
                  key={c.id}
                  className="rounded-lg bg-white/[0.03] border border-white/[0.04] overflow-hidden"
                >
                  {/* Contract header */}
                  <div className="px-3 py-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm text-[var(--text-primary)]">
                        Lever{" "}
                        <span className="text-[var(--gold-light)] font-semibold">
                          {c.quantity}x {c.itemName}
                        </span>{" "}
                        til{" "}
                        <span className="text-[var(--text-primary)] font-medium">
                          {c.targetCityName}
                        </span>
                      </div>
                      <span className="text-emerald-400 font-mono text-sm font-semibold shrink-0">
                        +{c.reward}d
                      </span>
                    </div>

                    {/* Progress */}
                    <div className="mt-2">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[var(--text-secondary)]">
                          {c.delivered}/{c.quantity} levert
                        </span>
                        <span
                          className={`font-mono ${isUrgent ? "text-red-400 animate-pulse-hp" : "text-[var(--text-secondary)]"}`}
                        >
                          {remaining}s igjen
                        </span>
                      </div>
                      <div className="progress-track h-1.5">
                        <div
                          className="progress-fill h-full bg-gradient-to-r from-[var(--gold-dim)] to-[var(--gold)]"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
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
