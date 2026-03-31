import { useEffect, useState } from "react";
import { useGameState } from "../hooks/useGameState";
import { setState } from "../../game/GameState";
import { MILESTONES, RANK_NAMES } from "../../game/systems/CampaignSystem";

export function MilestoneToast() {
  const state = useGameState();
  const [visible, setVisible] = useState(false);
  const [milestone, setMilestone] = useState<(typeof MILESTONES)[number] | null>(null);

  useEffect(() => {
    if (!state.pendingMilestone) return;

    const m = MILESTONES.find((ms) => ms.id === state.pendingMilestone);
    if (!m) return;

    setMilestone(m);
    // Small delay before showing to allow state to settle
    const showTimer = setTimeout(() => setVisible(true), 100);

    // Hide after 4 seconds
    const hideTimer = setTimeout(() => {
      setVisible(false);
    }, 4100);

    // Clear pending after animation completes
    const clearTimer = setTimeout(() => {
      setState({ pendingMilestone: null });
      setMilestone(null);
    }, 4600);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
      clearTimeout(clearTimer);
    };
  }, [state.pendingMilestone]);

  if (!milestone) return null;

  const rankName = RANK_NAMES[milestone.rank] || milestone.rank;

  return (
    <div
      className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-[60]"
      style={{
        opacity: visible ? 1 : 0,
        transform: `translateX(-50%) translateY(${visible ? "0" : "-12px"})`,
        transition: "opacity 0.5s ease, transform 0.5s ease",
      }}
    >
      <div className="bg-gray-900/95 border-2 border-amber-500 rounded-lg px-6 py-4 text-center shadow-2xl shadow-amber-900/30 min-w-64">
        <p className="text-amber-400 text-xs font-bold uppercase tracking-widest mb-1">
          Milepæl oppnådd!
        </p>
        <p className="text-amber-200 text-lg font-bold">{milestone.name}</p>
        <p className="text-amber-200/60 text-xs mt-1">{milestone.description}</p>
        <p className="text-amber-400/80 text-xs mt-2">
          Ny rang: {rankName}
        </p>
      </div>
    </div>
  );
}
