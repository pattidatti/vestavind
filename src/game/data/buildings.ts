export interface BuildingMaterial {
  itemId: string;
  quantity: number;
}

export interface BuildingLevel {
  costDukater: number;
  costMaterials: BuildingMaterial[];
  productionRate: number; // items per second
}

export interface BuildingType {
  id: string;
  name: string;
  icon: string;
  description: string;
  produces: string | null; // null for utility buildings (lager, marked)
  requires?: BuildingMaterial; // raw material consumed per production unit
  levels: BuildingLevel[];
  /** Utility buildings: special effect instead of production */
  effect?: "storage" | "trade_bonus";
  effectPerLevel?: number[]; // e.g. storage capacity bonus per level
}

export const BUILDING_TYPES: BuildingType[] = [
  {
    id: "gård",
    name: "Gård",
    icon: "🌾",
    description: "Dyrker korn på kystjord.",
    produces: "korn",
    levels: [
      { costDukater: 50, costMaterials: [{ itemId: "tømmer", quantity: 5 }], productionRate: 1 / 30 },
      { costDukater: 120, costMaterials: [{ itemId: "tømmer", quantity: 12 }, { itemId: "malm", quantity: 3 }], productionRate: 1 / 20 },
      { costDukater: 300, costMaterials: [{ itemId: "tømmer", quantity: 25 }, { itemId: "malm", quantity: 8 }], productionRate: 1 / 12 },
    ],
  },
  {
    id: "fiskeri",
    name: "Fiskeri",
    icon: "🐟",
    description: "Fanger fisk ved kysten.",
    produces: "fisk",
    levels: [
      { costDukater: 30, costMaterials: [{ itemId: "tømmer", quantity: 3 }], productionRate: 1 / 25 },
      { costDukater: 90, costMaterials: [{ itemId: "tømmer", quantity: 8 }, { itemId: "malm", quantity: 2 }], productionRate: 1 / 16 },
      { costDukater: 250, costMaterials: [{ itemId: "tømmer", quantity: 20 }, { itemId: "malm", quantity: 6 }], productionRate: 1 / 10 },
    ],
  },
  {
    id: "sagbruk",
    name: "Sagbruk",
    icon: "🪵",
    description: "Skjærer tømmer fra nærliggende skog.",
    produces: "tømmer",
    levels: [
      { costDukater: 80, costMaterials: [{ itemId: "malm", quantity: 3 }], productionRate: 1 / 45 },
      { costDukater: 200, costMaterials: [{ itemId: "malm", quantity: 8 }], productionRate: 1 / 30 },
      { costDukater: 450, costMaterials: [{ itemId: "malm", quantity: 15 }], productionRate: 1 / 18 },
    ],
  },
  {
    id: "gruve",
    name: "Gruve",
    icon: "⛏️",
    description: "Utvinner malm fra fjellet.",
    produces: "malm",
    levels: [
      { costDukater: 100, costMaterials: [{ itemId: "tømmer", quantity: 10 }], productionRate: 1 / 60 },
      { costDukater: 280, costMaterials: [{ itemId: "tømmer", quantity: 20 }], productionRate: 1 / 40 },
      { costDukater: 600, costMaterials: [{ itemId: "tømmer", quantity: 40 }, { itemId: "malm", quantity: 10 }], productionRate: 1 / 25 },
    ],
  },
  {
    id: "veveri",
    name: "Veveri",
    icon: "🧵",
    description: "Vever tekstil fra lin og ull.",
    produces: "tekstil",
    levels: [
      { costDukater: 70, costMaterials: [{ itemId: "tømmer", quantity: 5 }, { itemId: "malm", quantity: 3 }], productionRate: 1 / 40 },
      { costDukater: 180, costMaterials: [{ itemId: "tømmer", quantity: 12 }, { itemId: "malm", quantity: 6 }], productionRate: 1 / 26 },
      { costDukater: 400, costMaterials: [{ itemId: "tømmer", quantity: 25 }, { itemId: "malm", quantity: 12 }], productionRate: 1 / 16 },
    ],
  },
  {
    id: "lager",
    name: "Lager",
    icon: "🏚️",
    description: "Øker byens lagringskapasitet.",
    produces: null,
    effect: "storage",
    effectPerLevel: [20, 40, 80],
    levels: [
      { costDukater: 40, costMaterials: [{ itemId: "tømmer", quantity: 8 }], productionRate: 0 },
      { costDukater: 120, costMaterials: [{ itemId: "tømmer", quantity: 16 }, { itemId: "malm", quantity: 4 }], productionRate: 0 },
      { costDukater: 300, costMaterials: [{ itemId: "tømmer", quantity: 30 }, { itemId: "malm", quantity: 10 }], productionRate: 0 },
    ],
  },
  {
    id: "marked",
    name: "Marked",
    icon: "🏪",
    description: "Bedre handelspriser i denne byen.",
    produces: null,
    effect: "trade_bonus",
    effectPerLevel: [5, 10, 15], // % bonus
    levels: [
      { costDukater: 120, costMaterials: [{ itemId: "tømmer", quantity: 10 }, { itemId: "malm", quantity: 5 }], productionRate: 0 },
      { costDukater: 350, costMaterials: [{ itemId: "tømmer", quantity: 20 }, { itemId: "malm", quantity: 12 }], productionRate: 0 },
      { costDukater: 800, costMaterials: [{ itemId: "tømmer", quantity: 40 }, { itemId: "malm", quantity: 25 }], productionRate: 0 },
    ],
  },
];

export function getBuildingType(id: string): BuildingType | undefined {
  return BUILDING_TYPES.find((b) => b.id === id);
}
