import { useEffect, useRef, useState } from "react";
import {
  getBattleState,
  playerAction,
  endBattle,
} from "../../game/systems/BattleSystem";
import type { BattleAction } from "../../game/systems/BattleSystem";
import { useGameState } from "../hooks/useGameState";

const RANGE_LABELS: Record<string, string> = {
  langt: "Lang avstand",
  middels: "Middels avstand",
  nært: "Nært hold",
};

export function BattlePanel() {
  const gameState = useGameState();
  const [, forceUpdate] = useState(0);
  const logEndRef = useRef<HTMLDivElement>(null);

  // Force re-render when battle state changes (since it's outside React state)
  useEffect(() => {
    const interval = setInterval(() => forceUpdate((n) => n + 1), 100);
    return () => clearInterval(interval);
  }, []);

  const battle = getBattleState();
  if (!battle.active) return null;

  const enemy = battle.enemy!;
  const isOver = battle.result !== "none";

  // Scroll log to bottom
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [battle.log.length]);

  function handleAction(action: BattleAction) {
    if (!battle.playerTurn || isOver) return;
    playerAction(action);
  }

  function handleEndBattle() {
    endBattle();
  }

  const enemyHpPct = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
  const playerHpPct = Math.max(
    0,
    (gameState.shipHp / gameState.shipMaxHp) * 100
  );

  return (
    <div className="pointer-events-auto absolute inset-0 bg-black/80 flex items-center justify-center z-[70]">
      <div className="w-[500px] max-h-[90vh] bg-gray-900 border-2 border-red-900/60 rounded-lg overflow-hidden font-mono text-sm shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 bg-red-950/50 border-b border-red-900/40 text-center">
          <h2 className="text-red-300 text-base font-bold">Sjøslag!</h2>
          <p className="text-red-200/60 text-xs">{RANGE_LABELS[battle.range]}</p>
        </div>

        {/* Ship stats */}
        <div className="grid grid-cols-2 gap-4 p-4 border-b border-red-900/30">
          {/* Player */}
          <div>
            <p className="text-amber-200 text-xs font-bold mb-1">Ditt skip</p>
            <div className="w-full h-2 bg-gray-800 rounded overflow-hidden">
              <div
                className="h-full bg-green-500 transition-all duration-300"
                style={{ width: `${playerHpPct}%` }}
              />
            </div>
            <p className="text-amber-200/60 text-xs mt-0.5">
              {gameState.shipHp}/{gameState.shipMaxHp} HP
            </p>
          </div>

          {/* Enemy */}
          <div>
            <p className="text-red-300 text-xs font-bold mb-1">{enemy.name}</p>
            <div className="w-full h-2 bg-gray-800 rounded overflow-hidden">
              <div
                className="h-full bg-red-500 transition-all duration-300"
                style={{ width: `${enemyHpPct}%` }}
              />
            </div>
            <p className="text-red-300/60 text-xs mt-0.5">
              {enemy.hp}/{enemy.maxHp} HP | {enemy.crew} mannskap
            </p>
          </div>
        </div>

        {/* Battle log */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 max-h-48">
          {battle.log.map((msg, i) => (
            <p
              key={i}
              className={`text-xs py-0.5 ${
                i === battle.log.length - 1
                  ? "text-amber-200"
                  : "text-amber-200/40"
              }`}
            >
              {msg}
            </p>
          ))}
          <div ref={logEndRef} />
        </div>

        {/* Actions */}
        <div className="p-3 border-t border-red-900/30">
          {isOver ? (
            <div className="text-center">
              <p className="text-amber-200 mb-3">
                {battle.result === "victory_sunk" && "Seier! Fienden er nedkjempet."}
                {battle.result === "victory_captured" && "Seier! Du kapret fiendens skip!"}
                {battle.result === "fled" && "Du flyktet fra kampen."}
                {battle.result === "defeated" && "Skipet ditt ble senket..."}
              </p>
              <button
                onClick={handleEndBattle}
                className="px-6 py-2 bg-amber-800/60 hover:bg-amber-700/80 text-amber-200 rounded text-sm font-bold"
              >
                {battle.result === "defeated" ? "Prøv igjen" : "Fortsett"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => handleAction("skyt")}
                disabled={!battle.playerTurn}
                className="px-2 py-2 bg-red-900/50 hover:bg-red-800/70 disabled:opacity-30 text-red-200 rounded text-xs font-bold"
                title="Fyr kanoner!"
              >
                Skyt
              </button>
              <button
                onClick={() => handleAction("manøvrer_nær")}
                disabled={!battle.playerTurn || battle.range === "nært"}
                className="px-2 py-2 bg-blue-900/50 hover:bg-blue-800/70 disabled:opacity-30 text-blue-200 rounded text-xs font-bold"
                title="Seil nærmere"
              >
                Nærme seg
              </button>
              <button
                onClick={() => handleAction("manøvrer_fjern")}
                disabled={!battle.playerTurn || battle.range === "langt"}
                className="px-2 py-2 bg-blue-900/50 hover:bg-blue-800/70 disabled:opacity-30 text-blue-200 rounded text-xs font-bold"
                title="Ta avstand"
              >
                Ta avstand
              </button>
              <button
                onClick={() => handleAction("borde")}
                disabled={!battle.playerTurn || battle.range !== "nært"}
                className="px-2 py-2 bg-orange-900/50 hover:bg-orange-800/70 disabled:opacity-30 text-orange-200 rounded text-xs font-bold"
                title="Entring! Må være på nært hold."
              >
                Borde
              </button>
              <button
                onClick={() => handleAction("flykt")}
                disabled={!battle.playerTurn}
                className="px-2 py-2 bg-gray-700/50 hover:bg-gray-600/70 disabled:opacity-30 text-gray-200 rounded text-xs font-bold"
                title="Forsøk å flykte"
              >
                Flykt
              </button>
              <button
                onClick={() => handleAction("reparer")}
                disabled={
                  !battle.playerTurn ||
                  !gameState.cargo.find(
                    (c) => c.itemId === "tømmer" && c.quantity > 0
                  )
                }
                className="px-2 py-2 bg-green-900/50 hover:bg-green-800/70 disabled:opacity-30 text-green-200 rounded text-xs font-bold"
                title="Reparer skipet (krever tømmer)"
              >
                Reparer
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
