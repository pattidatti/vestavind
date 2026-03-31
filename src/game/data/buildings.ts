export interface BuildingMaterial {
  itemId: string;
  quantity: number;
}

export interface BuildingType {
  id: string;
  name: string;
  description: string;
  costDukater: number;
  costMaterials: BuildingMaterial[];
  produces: string;
  productionTime: number; // ms
  crewRequired: number;
  requires?: BuildingMaterial; // raw material consumed per production cycle
}

export const BUILDING_TYPES: BuildingType[] = [
  {
    id: "farm",
    name: "Farm",
    description: "Dyrker korn på kystjord.",
    costDukater: 100,
    costMaterials: [{ itemId: "tømmer", quantity: 5 }],
    produces: "korn",
    productionTime: 45000,
    crewRequired: 1,
  },
  {
    id: "sagbruk",
    name: "Sagbruk",
    description: "Skjærer tømmer fra nærliggende skog.",
    costDukater: 120,
    costMaterials: [
      { itemId: "tømmer", quantity: 3 },
      { itemId: "malm", quantity: 2 },
    ],
    produces: "tømmer",
    productionTime: 60000,
    crewRequired: 1,
  },
  {
    id: "gruve",
    name: "Gruve",
    description: "Utvinner malm fra fjellet.",
    costDukater: 150,
    costMaterials: [{ itemId: "tømmer", quantity: 5 }],
    produces: "malm",
    productionTime: 75000,
    crewRequired: 2,
  },
  {
    id: "fiskeri",
    name: "Fiskeri",
    description: "Fanger fisk ved kysten.",
    costDukater: 80,
    costMaterials: [{ itemId: "tømmer", quantity: 3 }],
    produces: "fisk",
    productionTime: 30000,
    crewRequired: 1,
  },
  {
    id: "veveri",
    name: "Veveri",
    description: "Vever tekstil fra lin og ull. Krever korn som råvare.",
    costDukater: 200,
    costMaterials: [
      { itemId: "tømmer", quantity: 4 },
      { itemId: "malm", quantity: 2 },
    ],
    produces: "tekstil",
    productionTime: 60000,
    crewRequired: 1,
    requires: { itemId: "korn", quantity: 1 },
  },
  {
    id: "smedje",
    name: "Smedje",
    description: "Smir verktøy og beslag av malm.",
    costDukater: 250,
    costMaterials: [
      { itemId: "tømmer", quantity: 6 },
      { itemId: "malm", quantity: 4 },
    ],
    produces: "malm",
    productionTime: 90000,
    crewRequired: 2,
    requires: { itemId: "malm", quantity: 2 },
  },
];

export function getBuildingType(id: string): BuildingType | undefined {
  return BUILDING_TYPES.find((b) => b.id === id);
}
