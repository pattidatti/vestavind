import { useState, useEffect } from "react";
import type { GameState } from "../../game/GameState";
import { getState, subscribe } from "../../game/GameState";

export function useGameState(): GameState {
  const [state, setState] = useState<GameState>(getState());

  useEffect(() => {
    return subscribe(setState);
  }, []);

  return state;
}
