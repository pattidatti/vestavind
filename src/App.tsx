import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { createGameConfig } from "./game/config";
import { loadGame } from "./game/GameState";
import { HUD } from "./ui/components/HUD";

function App() {
  const gameRef = useRef<Phaser.Game | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    // Try to load saved game
    loadGame();

    const config = createGameConfig(containerRef.current);
    gameRef.current = new Phaser.Game(config);

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div className="relative w-full h-screen">
      <div ref={containerRef} className="absolute inset-0" />
      <HUD />
    </div>
  );
}

export default App;
