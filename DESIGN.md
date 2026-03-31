# Vestavind — Game Design Document

## 1. Konsept

**Tittel:** Vestavind
**Sjanger:** Handels-, utforsknings- og strategispill
**Setting:** Fantasy-verden med ekte geografi (kystlinjer, hav, øyer fra den virkelige verden, men med fiktive byer, fraksjoner og historie)
**Visuell stil:** Pikselart
**Perspektiv:** Top-down med fritt scrollende kamera
**Mål:** Bygg det største handelsimperiet — kontroller handelsruter, byer og rikdom

---

## 2. Kjerneløkke

```
Seil → Utforsk → Handl → Koloniser → Oppgrader → Seil videre
```

1. **Seil** mellom byer og ukjente farvann med aktiv skipsstyring
2. **Utforsk** nytt terreng gjennom fog of war
3. **Handl** varer med progressivt mer komplekse mekanikker
4. **Koloniser** ved å bygge utposter eller erobre eksisterende byer
5. **Oppgrader** skipet med moduler, rekrutter spesialister
6. **Kjemp** i turbaserte sjøslag mot pirater, fraksjoner eller rivaler

---

## 3. Seiling og navigasjon

- **Aktiv styring**: Spilleren kontrollerer skipet direkte (WASD / piltaster / musdrag)
- **Forenklet vind**: Vindretning og styrke varierer over kartet og tid. Vind påvirker fart men blokkerer ikke retning. Medvind = raskere, motvind = tregere
- **Kart**: 30-50 byer spredt over virkelig geografi. Havstrømmer kan gi speedboost langs visse ruter
- **Fog of war**: Kartet er skjult og avdekkes gradvis når spilleren seiler. Kystlinjer dukker opp, deretter detaljer (havner, ressurser, farer)
- **Farer**: Grunner, stormer, piratområder — krever oppmerksomhet under seiling

---

## 4. Handelssystem (progressivt)

### Fase 1 — Basishandel
- **3-5 basisvarer**: Korn, tømmer, fisk, malm, tekstil
- Byer har faste produksjons- og forbruksprofiler
- Kjøp billig der det produseres, selg dyrt der det trengs

### Fase 2 — Tilbud og etterspørsel
Låses opp etter kampanjeprogresjon:
- Dynamiske priser basert på spillerens handlinger og tid
- Nye varer: Krydder, vin, silke, våpen
- Overproduksjon senker priser, mangel øker dem

### Fase 3 — Produksjonskjeder og monopol
Senere i spillet:
- Avanserte varer (smykker, kanoner, skip) krever råvarer + bygninger
- Spilleren kan forsøke monopol på spesifikke varer
- Handelsavtaler med fraksjoner

### Valuta
Én felles valuta: **Dukater**

---

## 5. Kolonisering

### Bygge utposter
- Finn ubebodde kystområder med ressurser
- Invester dukater og materialer for å grunnlegge en utpost
- Bygg produksjonsbygninger:
  - **Farm** → Korn
  - **Sagbruk** → Tømmer
  - **Gruve** → Malm
  - **Fiskeri** → Fisk
  - **Veveri** → Tekstil (krever lin fra farm)
  - **Smedje** → Våpen/verktøy (krever malm)
- Bygninger produserer varer over tid, krever mannskap

### Erobre byer
- Angrip eksisterende byer via kampsystemet
- Suksess avhenger av militær styrke vs. byens forsvar
- Erobrede byer gir tilgang til deres produksjon og handel
- Påvirker relasjoner med fraksjoner negativt

---

## 6. Fraksjoner

Fire fraksjoner med distinkte identiteter:

### Nordlysalliansen
- **Område:** Nordlige farvann (Skandinavia, Nordsjøen, Island)
- **Styrke:** Utforskning og overlevelse. Hardføre mannskap, bonus til seiling i kaldt vær
- **Handelsfokus:** Tømmer, fisk, pelsverk
- **Holdning:** Nøytral, respekterer styrke og oppdagelser

### Gullkysten
- **Område:** Middelhavet og sørlige kyster
- **Styrke:** Handel og rikdom. Bedre priser, større markeder
- **Handelsfokus:** Vin, silke, krydder, luksus
- **Holdning:** Vennlig mot handelspartnere, forakter pirater

### Stormvokterne
- **Område:** Atlantiske øyer og fjerne kyster
- **Styrke:** Navigasjon og kunnskap. Selger sjøkart, gir navigasjonsbonuser
- **Handelsfokus:** Eksotiske varer, kunnskap, sjøkart
- **Holdning:** Mystisk, nøytral, handler med alle

### Jernflåten
- **Område:** Vestlige kyster og strategiske sund
- **Styrke:** Militær makt. Sterkere skip, bedre kanoner, dominerer sjøveier
- **Handelsfokus:** Våpen, malm, krigsutstyr
- **Holdning:** Aggressiv, krever tributt, respekterer militær styrke

### Relasjoner
- Spilleren starter som uavhengig
- Handlinger påvirker rykte med hver fraksjon (-100 til +100)
- Høyt rykte: Bedre priser, tilgang til spesialvarer, allianser
- Lavt rykte: Nektet tilgang til havner, angrepet av fraksjonens skip

---

## 7. Skipssystem (modulbasert)

### Skipstyper (3-4 basistyper)
| Type | Fart | Last | HP | Modulslots |
|------|------|------|----|------------|
| Slupp | Høy | Lav | Lav | 2 |
| Brigg | Middels | Middels | Middels | 4 |
| Galleon | Lav | Høy | Høy | 6 |
| Fregatt | Middels | Middels | Høy | 5 |

### Moduler
- **Seil**: Forbedret fart, bedre vindeffektivitet
- **Skrog**: Mer HP, motstand mot stormer
- **Lasterom**: Mer lastekapasitet
- **Kanoner**: Økt kampkraft
- **Navigasjon**: Bedre vindbonus, kartrekkevidde
- **Lugar**: Plass til mer mannskap
- **Pansring**: Reduserer skade i kamp

---

## 8. Mannskap

### Rekruttering
- Hyr mannskap i havnebyer
- Ulike spesialister tilgjengelig:
  - **Matroser** — Grunnmannskap, nødvendig for å seile
  - **Navigatør** — Øker kartrekkevidde, bedre vindeffektivitet
  - **Kirurg** — Reduserer tap i kamp, helbreder mannskap
  - **Kanonier** — Øker kampskade
  - **Handelsmann** — Bedre priser ved handel
  - **Speider** — Øker fog of war-avdekking

### Behov
- Mannskap trenger **mat** (forbrukes over tid)
- **Moral** synker ved: lite mat, lange reiser uten havn, tap i kamp
- Lav moral → dårligere ytelse, risiko for mytteri
- Moral økes ved: havnebesøk, god mat, seire, lønnsutbetaling

---

## 9. Kampsystem (turbasert)

Når spilleren møter fiendtlige skip:

### Kampskjerm
Enkel kommando-basert kamp (ikke rutenett):

**Hver tur velger spilleren:**
1. **Skyt** — Fyr kanoner. Skade basert på kanoner + kanonier-bonus
2. **Manøvrer** — Endre posisjon (nærme seg / ta avstand). Påvirker treffsikkerhet
3. **Borde** — Entring! Mannskap vs. mannskap. Risikabelt men kan kapre skip
4. **Flykt** — Forsøk å seile unna. Suksess basert på fart vs. fiendens fart
5. **Reparer** — Bruk en tur på å tette hull. Krever tømmer i lasten

### Utfall
- Senk fienden → Plyndre vrakgods
- Kapre fienden → Få skipet (selg eller bruk), ta last
- Overgi seg → Mist last men behold skipet
- Flykt → Ingen tap, men fienden kan forfølge

---

## 10. Kampanje

### Hovedhistorie
Spilleren starter som en fattig sjømann med en liten slupp og noen dukater. Målet er å bygge det mektigste handelsimperiet verden har sett.

### Kampanjeprogresjon (milestones)
1. **Kysthandler** — Tjen dine første 1000 dukater
2. **Kartlegger** — Oppdager 10 byer
3. **Handelsmann** — Eier en utpost med produksjon
4. **Kaptein** — Oppgrader til en brigg, ha 20 mannskap
5. **Handelsfyrste** — Kontroller 3 handelsruter, 5000 dukater formue
6. **Erobrer** — Ta kontroll over en eksisterende by
7. **Admiral** — Eier en galleon med fullt mannskap
8. **Imperiebygger** — 5 kolonier med produksjon, allianser med 2 fraksjoner
9. **Handelskeiser** — 20 000 dukater formue, kontroll over 10 byer, handelsmonopol på minst én vare

Kampanjen avsluttes når spilleren når "Handelskeiser"-milepælen.

### Låse opp mekanikker
- Fase 2 handel låses opp ved "Handelsmann"
- Fase 3 handel låses opp ved "Handelsfyrste"
- Erobring låses opp ved "Kaptein"
- Avanserte moduler låses opp ved "Admiral"

---

## 11. Multiplayer

### Modus
- **Online multiplayer** via Firebase Realtime Database / Firestore
- Samme kart, spillere kan handle med hverandre, krige, eller ignorere hverandre
- Turbasert synkronisering (ikke sanntid — reduserer kompleksitet)
- Alternativt: Asynkron multiplayer (ta din tur når du vil)

### MVP-notat
Multiplayer er **ikke del av MVP**. Implementeres etter at single-player kampanjen fungerer.

---

## 12. Teknisk arkitektur

### Stack
- **Phaser 3** — Spillmotor (rendering, input, tilemap, kamera)
- **React 19** — UI-lag (menyer, HUD, inventar, handelsvindu)
- **TypeScript** — Hele kodebasen
- **Vite** — Bundler og dev-server
- **Tailwind CSS** — Styling av React UI
- **Firebase** — Autentisering, skylagring, multiplayer (senere)
- **GitHub Pages** — Hosting

### Lagring
- **localStorage** — Hurtig autosave, offline-spill
- **Firebase Firestore** — Synk på tvers av enheter, multiplayer-state

### Prosjektstruktur
```
vestavind/
├── public/
│   └── assets/          # Pikselart sprites, tilesheets, lyd
├── src/
│   ├── main.tsx         # React entry
│   ├── App.tsx          # React app med Phaser-container
│   ├── game/
│   │   ├── config.ts        # Phaser game config
│   │   ├── GameState.ts     # Delt state mellom Phaser og React
│   │   ├── scenes/
│   │   │   ├── BootScene.ts     # Asset-lasting, placeholder-teksturer
│   │   │   ├── WorldScene.ts    # Hovedspillscene (kart, seiling)
│   │   │   ├── BattleScene.ts   # Turbasert kampscene
│   │   │   ├── PortScene.ts     # Havnescene (handel, rekruttering)
│   │   │   └── ColonyScene.ts   # Kolonistyring
│   │   ├── entities/
│   │   │   ├── Ship.ts
│   │   │   ├── Crew.ts
│   │   │   └── City.ts
│   │   ├── systems/
│   │   │   ├── TradeSystem.ts
│   │   │   ├── WindSystem.ts
│   │   │   ├── FogOfWar.ts
│   │   │   ├── FactionSystem.ts
│   │   │   └── CampaignSystem.ts
│   │   └── data/
│   │       ├── mapGenerator.ts  # Prosedyrelt Europa-kart
│   │       ├── cities.ts        # Bydefinisjoner
│   │       ├── items.ts         # Varedefinisjoner
│   │       ├── ships.json       # Skipstyper og moduler
│   │       └── factions.json    # Fraksjonsdata
│   ├── ui/
│   │   ├── components/      # React UI-komponenter
│   │   │   ├── HUD.tsx
│   │   │   ├── TradePanel.tsx
│   │   │   ├── InventoryPanel.tsx
│   │   │   ├── CrewPanel.tsx
│   │   │   ├── MapOverlay.tsx
│   │   │   └── BattleUI.tsx
│   │   └── hooks/
│   │       └── useGameState.ts
│   ├── services/
│   │   ├── SaveService.ts
│   │   └── firebase.ts
│   └── utils/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── postcss.config.js
```

---

## 13. MVP — Fase 1: Seiling + Handel

Det minimale spillbare produktet:

### Inkludert i MVP
1. **Kartscene** med virkelig geografi (forenklet pikselart tilemap)
   - Starter med et begrenset område (f.eks. Nordsjøen/Middelhavet)
   - 8-10 byer med unike vareprofiler
   - Enkel fog of war
2. **Aktiv seiling** med forenklet vindmekanikk
3. **Basishandel** (fase 1: 5 varer, kjøp/selg)
4. **Enkel HUD** (dukater, last, posisjon)
5. **Havnescene** med handel-UI
6. **localStorage-lagring**

### Ikke i MVP
- Kamp, kolonisering, mannskap, fraksjoner, multiplayer
- Disse bygges lag for lag etter MVP

---

## 14. Implementeringsrekkefølge

1. ~~Prosjektoppsett — Vite + React + Phaser 3 + TypeScript + Tailwind~~ ✅
2. ~~Verdenskart — Tilemap med virkelig geografi, kamera, scrolling~~ ✅
3. ~~Skipsbevegelse — Aktiv seiling, vindpåvirkning~~ ✅
4. ~~Fog of war — Gradvis avdekking av kartet~~ ✅
5. ~~Byer og havner — Plassering, havnescene, grunnleggende UI~~ ✅
6. ~~Handelssystem fase 1 — Kjøp/selg 5 varer, inventar~~ ✅
7. ~~HUD og UI — React overlay med spillinfo~~ ✅
8. ~~Lagring — localStorage autosave~~ ✅
9. ~~Kampanje fase 1 — Første milestones (Kysthandler, Kartlegger)~~ ✅
10. ~~Kamp — Turbasert kampsystem~~ ✅
11. ~~Mannskap — Rekruttering, mat, moral~~ ✅
12. ~~Fraksjoner — Ryktesystem, relasjoner~~ ✅
13. ~~Kolonisering — Utposter, bygninger, produksjon~~ ✅
14. Handel fase 2-3 — Dynamiske priser, produksjonskjeder
15. Skipmoduler — Oppgradering, flere skipstyper
16. Kampanje ferdig — Alle milestones, balansering
17. Firebase — Skylagring, brukerkontoer
18. Multiplayer — Online spill
19. GitHub Pages deploy — CI/CD pipeline
