import { useGameState } from "../hooks/useGameState";
import { SidePanel } from "./SidePanel";

interface TradeLogPanelProps {
  onClose: () => void;
}

export function TradeLogPanel({ onClose }: TradeLogPanelProps) {
  const state = useGameState();

  return (
    <SidePanel title="Handelslogg" onClose={onClose} width="w-80">
      <div className="p-4">
        {state.tradeLog.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-3xl mb-2 opacity-40">📜</div>
            <p className="text-[var(--text-secondary)] text-sm">Ingen handler ennå</p>
            <p className="text-[var(--text-secondary)] text-xs mt-1 opacity-60">
              Dine handler vil vises her
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {[...state.tradeLog].reverse().map((entry) => {
              const isBuy = entry.type === "buy";
              const total = entry.price * entry.quantity;
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`text-xs font-semibold px-1.5 py-0.5 rounded ${
                        isBuy
                          ? "bg-red-900/40 text-red-400"
                          : "bg-emerald-900/40 text-emerald-400"
                      }`}
                    >
                      {isBuy ? "Kjøpt" : "Solgt"}
                    </span>
                    <span className="text-[var(--text-primary)] text-sm truncate">
                      {entry.quantity}x {entry.itemName}
                    </span>
                  </div>
                  <div className="flex flex-col items-end shrink-0 ml-2">
                    <span
                      className={`font-mono text-sm font-medium ${
                        isBuy ? "text-red-400" : "text-emerald-400"
                      }`}
                    >
                      {isBuy ? "-" : "+"}{total}d
                    </span>
                    <span className="text-[var(--text-secondary)] text-[10px]">
                      {entry.cityName}
                    </span>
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
