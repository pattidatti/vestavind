# Vestavind

Seilbåt-handels- og koloniseringsspill. Fantasy-setting på virkelig geografi, pikselart, kampanje der målet er å bli Handelskeiser.

## Stack

- **Phaser 3** — Spillmotor (kart, seiling, sprites, kamera)
- **React 19** — UI-lag (HUD, handelspanel, menyer)
- **TypeScript** — Hele kodebasen
- **Vite 8** — Bundler og dev-server
- **Tailwind CSS v4** — Styling (via PostCSS, ikke Vite-plugin)
- **Firebase** — Planlagt for skylagring og multiplayer (ikke implementert ennå)
- **GitHub Pages** — Hosting

## Kommandoer

```bash
npm run dev       # Vite dev-server med HMR
npm run build     # TypeScript + Vite produksjonsbygg
npm run lint      # ESLint
npm run preview   # Forhåndsvis produksjonsbygg
```

## Arkitektur

Hybrid React + Phaser 3. Phaser rendrer spillverdenen, React rendrer UI-overlay oppå.

```
src/
├── game/                    # Phaser-kode
│   ├── config.ts            # Phaser game config
│   ├── GameState.ts         # Delt state (Phaser ↔ React) med subscribe-pattern
│   ├── scenes/
│   │   ├── BootScene.ts     # Laster assets, genererer placeholder-teksturer
│   │   └── WorldScene.ts    # Hovedscene: kart, seiling, byer, fog of war
│   ├── systems/
│   │   ├── WindSystem.ts    # Vindretning/styrke, fartsmultiplikator
│   │   └── FogOfWar.ts      # Kartavdekking
│   └── data/
│       ├── mapGenerator.ts  # Prosedyrelt Europa-kart (200x150 tiles)
│       ├── cities.ts        # 10 byer med fraksjoner og vareprofiler
│       └── items.ts         # 5 varer (korn, fisk, tømmer, malm, tekstil)
├── ui/                      # React UI
│   ├── components/
│   │   ├── HUD.tsx          # Toppbar: dukater, last, HP, byer oppdaget
│   │   └── TradePanel.tsx   # Kjøp/selg-panel for byer
│   └── hooks/
│       └── useGameState.ts  # React hook som subscriberer til GameState
├── App.tsx                  # Binder Phaser-canvas og React UI
└── main.tsx                 # Entry point
```

### State-mønster

`GameState.ts` er en enkel store med `getState()`, `setState()`, og `subscribe()`. Phaser-scener oppdaterer state, React-komponenter subscriberer via `useGameState()`.

## Konvensjoner

- Alt UI-tekst er på **norsk (bokmål)**
- Varenavn, bynavn, og fraksjonsnavn er norske
- Pikselart-sprites genereres programmatisk i `BootScene` (placeholder)
- `TILE_SIZE = 16` overalt
- 4 fraksjoner: Nordlysalliansen, Gullkysten, Stormvokterne, Jernflåten
- Valuta: dukater

## Status

MVP under utvikling. Implementert: seiling, vindmekanikk, fog of war, basishandel, 10 byer.
Ikke implementert ennå: kamp, mannskap, kolonisering, fraksjonsrelasjoner, multiplayer, Firebase.
