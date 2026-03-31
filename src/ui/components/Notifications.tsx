import { useGameState } from "../hooks/useGameState";

const TYPE_STYLES = {
  info: "bg-amber-900/80 border-amber-600/60 text-amber-200",
  success: "bg-green-900/80 border-green-600/60 text-green-200",
  warning: "bg-red-900/80 border-red-600/60 text-red-200",
};

export function Notifications() {
  const state = useGameState();

  if (state.notifications.length === 0) return null;

  return (
    <div className="absolute top-14 left-1/2 -translate-x-1/2 flex flex-col gap-2 z-60 pointer-events-none">
      {state.notifications.map((notif) => (
        <div
          key={notif.id}
          className={`px-4 py-2 rounded border font-mono text-sm animate-toast-in ${TYPE_STYLES[notif.type]}`}
        >
          {notif.message}
        </div>
      ))}
    </div>
  );
}
