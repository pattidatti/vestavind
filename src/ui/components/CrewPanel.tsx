import { useGameState } from "../hooks/useGameState";
import { setState } from "../../game/GameState";
import { CREW_ROLES, generateCrewMember } from "../../game/data/crew";
import type { CrewRole } from "../../game/data/crew";

export function CrewPanel() {
  const state = useGameState();

  if (!state.currentCity) return null;

  function hireCrew(role: CrewRole, cost: number) {
    if (state.dukater < cost) return;
    if (state.crew.length >= state.crewCapacity) return;

    const member = generateCrewMember(role);
    setState({
      dukater: state.dukater - cost,
      crew: [...state.crew, member],
    });
  }

  function dismissCrew(id: string) {
    setState({
      crew: state.crew.filter((c) => c.id !== id),
    });
  }

  // Count by role
  const roleCounts: Record<string, number> = {};
  for (const c of state.crew) {
    roleCounts[c.role] = (roleCounts[c.role] || 0) + 1;
  }

  return (
    <div className="pointer-events-auto absolute top-16 left-4 w-72 bg-gray-900/95 border border-blue-900/60 rounded-lg overflow-hidden font-mono text-sm shadow-2xl max-h-[70vh] flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-blue-900/40">
        <h2 className="text-blue-200 text-base font-bold">Mannskap</h2>
        <p className="text-blue-200/50 text-xs">
          {state.crew.length}/{state.crewCapacity} | Moral: {state.morale}%
        </p>
      </div>

      {/* Current crew */}
      <div className="flex-1 overflow-y-auto">
        {state.crew.length > 0 && (
          <div className="p-3 border-b border-blue-900/30">
            <p className="text-blue-200/60 text-xs font-bold mb-2">Ombord</p>
            {state.crew.map((member) => {
              const roleInfo = CREW_ROLES.find((r) => r.id === member.role);
              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between py-1"
                >
                  <span className="text-blue-100 text-xs">
                    {member.name}{" "}
                    <span className="text-blue-300/50">
                      ({roleInfo?.name || member.role})
                    </span>
                  </span>
                  <button
                    onClick={() => dismissCrew(member.id)}
                    className="text-red-400/50 hover:text-red-400 text-xs px-1"
                    title="Avskjedige"
                  >
                    &times;
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Hire */}
        <div className="p-3">
          <p className="text-blue-200/60 text-xs font-bold mb-2">
            Rekrutter i havn
          </p>
          {CREW_ROLES.map((role) => (
            <div
              key={role.id}
              className="flex items-center justify-between py-1.5 border-t border-blue-900/20"
            >
              <div className="flex-1 min-w-0">
                <p className="text-blue-100 text-xs font-bold">{role.name}</p>
                <p className="text-blue-200/40 text-[10px] truncate">
                  {role.description}
                </p>
              </div>
              <button
                onClick={() => hireCrew(role.id, role.hireCost)}
                disabled={
                  state.dukater < role.hireCost ||
                  state.crew.length >= state.crewCapacity
                }
                className="ml-2 px-2 py-1 bg-blue-900/50 hover:bg-blue-800/70 disabled:opacity-30 text-blue-200 rounded text-xs whitespace-nowrap"
              >
                {role.hireCost}d
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
