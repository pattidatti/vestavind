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
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--bg-deep)] z-50">
          <h1
            className="font-display text-[var(--gold-light)] text-4xl font-bold tracking-widest mb-4"
            style={{ textShadow: "0 2px 12px rgba(212, 168, 67, 0.3)" }}
          >
            Vestavind
          </h1>
          <div className="flex items-center gap-2">
            <div className="w-32 h-1 rounded-full overflow-hidden bg-[var(--border-wood)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--gold-dim)] to-[var(--gold)]"
                style={{
                  animation: "loading-bar 1.5s ease-in-out infinite",
                }}
              />
            </div>
          </div>
          <p className="text-[var(--text-secondary)] font-body text-sm mt-4 tracking-wide">
            Klargjør sjøkart...
          </p>
          <style>{`
            @keyframes loading-bar {
              0% { width: 0%; margin-left: 0%; }
              50% { width: 60%; margin-left: 20%; }
              100% { width: 0%; margin-left: 100%; }
            }
          `}</style>
        </div>
      )}
      {!loading && <HUD />}
    </div>
  );
}

export default App;
