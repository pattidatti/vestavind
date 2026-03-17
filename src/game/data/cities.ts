export interface CityData {
  id: string;
  name: string;
  x: number; // tile x
  y: number; // tile y
  faction: string;
  produces: string[]; // varer byen produserer (billig)
  demands: string[]; // varer byen trenger (dyrt)
  size: "small" | "medium" | "large";
}

export const CITIES: CityData[] = [
  // Nordlysalliansen (Scandinavia / Northern)
  {
    id: "nordvik",
    name: "Nordvik",
    x: 100,
    y: 12,
    faction: "nordlys",
    produces: ["fisk", "tømmer"],
    demands: ["korn", "tekstil"],
    size: "medium",
  },
  {
    id: "isfjord",
    name: "Isfjord",
    x: 55,
    y: 10,
    faction: "nordlys",
    produces: ["fisk"],
    demands: ["tømmer", "malm"],
    size: "small",
  },
  {
    id: "havneby",
    name: "Havneby",
    x: 97,
    y: 38,
    faction: "nordlys",
    produces: ["tømmer", "malm"],
    demands: ["korn", "fisk"],
    size: "medium",
  },

  // Gullkysten (Mediterranean / Southern)
  {
    id: "solhavn",
    name: "Solhavn",
    x: 88,
    y: 56,
    faction: "gullkysten",
    produces: ["korn", "tekstil"],
    demands: ["tømmer", "malm"],
    size: "large",
  },
  {
    id: "gullport",
    name: "Gullport",
    x: 100,
    y: 65,
    faction: "gullkysten",
    produces: ["korn"],
    demands: ["fisk", "tømmer"],
    size: "medium",
  },
  {
    id: "vindmark",
    name: "Vindmark",
    x: 73,
    y: 65,
    faction: "gullkysten",
    produces: ["korn", "tekstil"],
    demands: ["malm", "fisk"],
    size: "large",
  },

  // Stormvokterne (Atlantic Islands / Western)
  {
    id: "stormøy",
    name: "Stormøy",
    x: 68,
    y: 34,
    faction: "stormvokterne",
    produces: ["fisk"],
    demands: ["korn", "tømmer"],
    size: "small",
  },
  {
    id: "tåkehavn",
    name: "Tåkehavn",
    x: 78,
    y: 40,
    faction: "stormvokterne",
    produces: ["tekstil", "fisk"],
    demands: ["malm", "korn"],
    size: "medium",
  },

  // Jernflåten (Strategic straits / Eastern)
  {
    id: "jernborg",
    name: "Jernborg",
    x: 125,
    y: 48,
    faction: "jernflåten",
    produces: ["malm"],
    demands: ["korn", "tekstil"],
    size: "large",
  },
  {
    id: "kystfestning",
    name: "Kystfestning",
    x: 145,
    y: 52,
    faction: "jernflåten",
    produces: ["malm", "tekstil"],
    demands: ["fisk", "tømmer"],
    size: "medium",
  },
];
