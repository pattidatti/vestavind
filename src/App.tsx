import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { createGameConfig } from "./game/config";
import { loadGame } from "./game/GameState";
import { HUD } from "./ui/components/HUD";

function App() {
  const gameRef = useRef<Phaser.Game | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    // Try to load saved game
    loadGame();

    const config = createGameConfig(containerRef.current);
    const game = new Phaser.Game(config);
    gameRef.current = game;

    game.events.once("ready", () => setLoading(false));

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div className="relative w-full h-screen">
      <div ref={containerRef} className="absolute inset-0" />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0a1628] z-50">
          <div className="text-amber-200 font-mono text-lg animate-pulse">Laster Vestavind...</div>
        </div>
      )}
      {!loading && <HUD />}
    </div>
  );
}

export default App;
