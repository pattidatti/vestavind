import { useEffect, type ReactNode } from "react";

interface SidePanelProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: string;
}

export function SidePanel({ title, onClose, children, width = "w-96" }: SidePanelProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      className={`pointer-events-auto absolute top-4 right-4 bottom-20 ${width} animate-slide-in-right flex flex-col`}
    >
      <div className="game-panel panel-ornament rounded-lg flex flex-col h-full">
        {/* Header */}
        <div className="game-panel-header rounded-t-lg px-4 py-3 flex items-center justify-between shrink-0">
          <h2 className="font-display text-[var(--gold-light)] text-base font-semibold tracking-wide">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="text-[var(--text-secondary)] hover:text-[var(--gold-light)] text-xl leading-none transition-colors w-7 h-7 flex items-center justify-center rounded hover:bg-white/5"
            aria-label="Lukk"
          >
            &times;
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto game-scroll">
          {children}
        </div>
      </div>
    </div>
  );
}
