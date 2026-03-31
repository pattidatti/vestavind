import { useGameState } from "../hooks/useGameState";

const TYPE_STYLES = {
  info: "bg-[var(--bg-panel)] border-[var(--border-brass)] text-[var(--gold-light)]",
  success: "bg-[rgba(15,40,15,0.92)] border-emerald-800/60 text-emerald-300",
  warning: "bg-[rgba(40,15,15,0.92)] border-red-800/60 text-red-300",
};

const TYPE_ICONS = {
  info: "💬",
  success: "✓",
  warning: "⚠",
};

export function Notifications() {
  const state = useGameState();

  if (state.notifications.length === 0) return null;

  return (
    <div className="absolute top-6 left-1/2 -translate-x-1/2 flex flex-col gap-2 z-60 pointer-events-none">
      {state.notifications.map((notif) => (
        <div
          key={notif.id}
          className={`px-4 py-2.5 rounded-lg border font-body text-sm animate-toast-in flex items-center gap-2 shadow-lg backdrop-blur-sm ${TYPE_STYLES[notif.type]}`}
        >
          <span className="text-sm">{TYPE_ICONS[notif.type]}</span>
          {notif.message}
        </div>
      ))}
    </div>
  );
}
