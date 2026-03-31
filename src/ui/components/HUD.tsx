import { useState, useCallback } from "react";
import { useGameState } from "../hooks/useGameState";
import { getCargoWeight } from "../../game/GameState";
import { CITIES } from "../../game/data/cities";
import { TradePanel } from "./TradePanel";
import { Notifications } from "./Notifications";
import { ProgressBar } from "./ProgressBar";
import { CargoPanel } from "./CargoPanel";
import { CityMapPanel } from "./CityMapPanel";
import { TradeLogPanel } from "./TradeLogPanel";
import { ContractsPanel } from "./ContractsPanel";
import { Tooltip } from "./Tooltip";
import { MilestoneToast } from "./MilestoneToast";
import { BattlePanel } from "./BattlePanel";
import { CrewPanel } from "./CrewPanel";
import { ColonyPanel } from "./ColonyPanel";
import { CityPanel } from "./CityPanel";
import { MILESTONES, RANK_NAMES } from "../../game/systems/CampaignSystem";
import { getBattleState } from "../../game/systems/BattleSystem";

type PanelType = "cargo" | "cities" | "log" | "contracts" | null;

export function HUD() {
  const state = useGameState();
  const cargoWeight = getCargoWeight();
  const currentCity = state.currentCity
    ? CITIES.find((c) => c.id === state.currentCity)
    : null;
  const currentPlayerCity = state.currentPlayerCity
    ? state.playerCities.find((c) => c.id === state.currentPlayerCity) || null
    : null;
  const [showPanel, setShowPanel] = useState<PanelType>(null);

  const togglePanel = useCallback(
    (panel: PanelType) => setShowPanel((prev) => (prev === panel ? null : panel)),
    [],
  );
  const closePanel = useCallback(() => setShowPanel(null), []);

  const rankName = RANK_NAMES[state.currentRank] || state.currentRank;
  const nextMilestone = MILESTONES.find(
    (m) => !state.completedMilestones.includes(m.id)
  );

  let progressText = "";
  if (nextMilestone) {
    if (nextMilestone.id === "kysthandler") {
      progressText = `${Math.min(state.maxDukater, 1000)}/1000 dukater`;
    } else if (nextMilestone.id === "kartlegger") {
      progressText = `${state.discoveredCities.length}/10 byer`;
    } else if (nextMilestone.id === "handelsmann") {
      const hasProduction = state.outposts.some((o) => o.buildings.length > 0);
      progressText = hasProduction ? "Ferdig!" : "Bygg en utpost";
    } else if (nextMilestone.id === "erobrer") {
      progressText = `${state.conqueredCities.length}/1 by`;
    }
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-50">
      {/* ── Floating texts ── */}
      {state.floatingTexts.length > 0 && (
        <div className="absolute top-1/3 left-1/2 flex flex-col items-center gap-1 pointer-events-none">
          {state.floatingTexts.map((ft) => (
            <span
              key={ft.id}
              className={`animate-float-up font-display text-xl font-bold drop-shadow-lg ${
                ft.color === "green"
                  ? "text-emerald-400"
                  : "text-red-400"
              }`}
              style={{ textShadow: "0 2px 8px rgba(0,0,0,0.6)" }}
            >
              {ft.text}
            </span>
          ))}
        </div>
      )}

      {/* ── Notifications ── */}
      <Notifications />

      {/* ── Side Panels ── */}
      {showPanel === "cargo" && <CargoPanel onClose={closePanel} />}
      {showPanel === "cities" && <CityMapPanel onClose={closePanel} />}
      {showPanel === "log" && <TradeLogPanel onClose={closePanel} />}
      {showPanel === "contracts" && <ContractsPanel onClose={closePanel} />}

      {/* ── Player city panel ── */}
      {currentPlayerCity && <CityPanel city={currentPlayerCity} />}

      {/* ── City trade + crew panel ── */}
      {currentCity && !currentPlayerCity && (
        <>
          <TradePanel city={currentCity} />
          <CrewPanel />
        </>
      )}

      {/* ── Colony panel when near outpost ── */}
      {state.currentOutpost && !currentPlayerCity && <ColonyPanel />}

      {/* ── Battle panel ── */}
      {getBattleState().active && <BattlePanel />}

      {/* ── Milestone toast ── */}
      <MilestoneToast />

      {/* ── Bottom HUD Bar ── */}
      <div className="pointer-events-auto absolute bottom-0 left-0 right-0 animate-slide-in-up">
        <div className="mx-auto max-w-4xl px-4 pb-5">
          <div className="game-panel rounded-xl px-5 py-4">
            {/* Brass top accent line */}
            <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[var(--border-brass)] to-transparent opacity-50" />

            <div className="flex items-center justify-between gap-6">
              {/* ── Left: Ship Status ── */}
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[var(--border-brass)] to-[var(--gold-dim)] flex items-center justify-center shrink-0 shadow-inner">
                  <span className="text-lg leading-none" role="img" aria-label="skip">
                    ⛵
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 min-w-0">
                  <Tooltip text="Skipets helse. Repareres i havn.">
                    <ProgressBar
                      value={state.shipHp}
                      max={state.shipMaxHp}
                      label="HP"
                      invertThresholds
                      size="sm"
                    />
                  </Tooltip>
                  <Tooltip text="Lastekapasitet. Tyngre varer tar mer plass.">
                    <ProgressBar
                      value={cargoWeight}
                      max={state.cargoCapacity}
                      label="Last"
                      size="sm"
                    />
                  </Tooltip>
                </div>

                {state.stormActive && (
                  <span className="animate-storm text-xs font-bold font-display tracking-wider uppercase ml-1">
                    Storm!
                  </span>
                )}
              </div>

              {/* ── Center: Navigation Buttons ── */}
              <div className="flex items-center gap-1.5">
                <HudButton
                  label="Last"
                  icon="📦"
                  active={showPanel === "cargo"}
                  onClick={() => togglePanel("cargo")}
                  badge={state.cargo.length > 0 ? state.cargo.length : undefined}
                />
                <HudButton
                  label="Byer"
                  icon="🏘️"
                  active={showPanel === "cities"}
                  onClick={() => togglePanel("cities")}
                  badge={state.discoveredCities.length > 0 ? `${state.discoveredCities.length}/${CITIES.length}` : undefined}
                />
                <HudButton
                  label="Logg"
                  icon="📜"
                  active={showPanel === "log"}
                  onClick={() => togglePanel("log")}
                />
                {state.contracts.length > 0 && (
                  <HudButton
                    label="Kontrakter"
                    icon="📋"
                    active={showPanel === "contracts"}
                    onClick={() => togglePanel("contracts")}
                    badge={state.contracts.length}
                  />
                )}
              </div>

              {/* ── Right: Rang + Valuta ── */}
              <div className="flex items-center gap-3 shrink-0">
                {nextMilestone && (
                  <Tooltip text={`Neste: ${nextMilestone.name} — ${progressText}`}>
                    <span className="text-[var(--text-secondary)] text-xs font-body hidden lg:block">
                      {progressText}
                    </span>
                  </Tooltip>
                )}
                <Tooltip text={`Rang: ${rankName}. Mannskap: ${state.crew.length}/${state.crewCapacity}. Moral: ${state.morale}%`}>
                  <span className="text-[var(--gold-dim)] text-sm font-display">
                    {rankName}
                  </span>
                </Tooltip>
                <Tooltip text="Valutaen din. Tjen mer ved handel!">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--gold)] to-[var(--gold-dim)] flex items-center justify-center shadow-md">
                      <span className="text-[var(--border-wood)] text-xs font-bold font-display">D</span>
                    </div>
                    <span className="text-[var(--gold-light)] font-mono text-lg font-semibold tabular-nums">
                      {state.dukater}
                    </span>
                  </div>
                </Tooltip>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Controls hint ── */}
      <div className="pointer-events-none absolute bottom-20 left-4 text-[var(--text-secondary)] opacity-40 text-xs font-body">
        Klikk: Seil &middot; WASD: Panorer &middot; Mellomrom: Sentrer &middot; Scroll: Zoom &middot; F: Grunnlegg utpost
      </div>
    </div>
  );
}

/** HUD bottom bar button */
function HudButton({
  label,
  icon,
  active,
  onClick,
  badge,
}: {
  label: string;
  icon: string;
  active: boolean;
  onClick: () => void;
  badge?: number | string;
}) {
  return (
    <Tooltip text={label}>
      <button
        onClick={onClick}
        className={`
          relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-all duration-150
          ${
            active
              ? "bg-[var(--gold-dim)]/20 border border-[var(--border-brass)]/60 shadow-inner"
              : "hover:bg-white/5 border border-transparent"
          }
        `}
      >
        <span className="text-lg leading-none">{icon}</span>
        <span
          className={`text-xs font-medium tracking-wide ${
            active ? "text-[var(--gold-light)]" : "text-[var(--text-secondary)]"
          }`}
        >
          {label}
        </span>
        {badge !== undefined && (
          <span className="absolute -top-1 -right-1 bg-[var(--gold-dim)] text-[var(--text-primary)] text-[9px] font-bold rounded-full min-w-4 h-4 flex items-center justify-center px-1">
            {badge}
          </span>
        )}
      </button>
    </Tooltip>
  );
}
