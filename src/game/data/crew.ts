export type CrewRole =
  | "matros"
  | "navigatør"
  | "kirurg"
  | "kanonier"
  | "handelsmann"
  | "speider";

export interface CrewMember {
  id: string;
  name: string;
  role: CrewRole;
}

export interface CrewRoleInfo {
  id: CrewRole;
  name: string;
  description: string;
  hireCost: number;
}

export const CREW_ROLES: CrewRoleInfo[] = [
  {
    id: "matros",
    name: "Matros",
    description: "Grunnmannskap. Nødvendig for å seile.",
    hireCost: 20,
  },
  {
    id: "navigatør",
    name: "Navigatør",
    description: "Bedre vindeffektivitet og kartrekkevidde.",
    hireCost: 60,
  },
  {
    id: "kirurg",
    name: "Kirurg",
    description: "Reduserer tap i kamp, helbreder mannskap.",
    hireCost: 80,
  },
  {
    id: "kanonier",
    name: "Kanonier",
    description: "Øker kampskade.",
    hireCost: 50,
  },
  {
    id: "handelsmann",
    name: "Handelsmann",
    description: "Bedre priser ved handel.",
    hireCost: 70,
  },
  {
    id: "speider",
    name: "Speider",
    description: "Øker fog of war-avdekking.",
    hireCost: 45,
  },
];

// Norwegian first names for random crew generation
const NAMES = [
  "Erik", "Lars", "Bjørn", "Olav", "Sigurd", "Harald", "Magnus",
  "Torstein", "Gunnar", "Ragnvald", "Leif", "Håkon", "Ivar", "Arne",
  "Knut", "Svein", "Trond", "Einar", "Rolf", "Finn", "Nils", "Per",
  "Thorbjørn", "Stein", "Audun", "Vidar", "Geir", "Oddvar", "Halvor",
];

let nextId = 1;

export function generateCrewMember(role: CrewRole): CrewMember {
  const name = NAMES[Math.floor(Math.random() * NAMES.length)];
  return {
    id: `crew_${nextId++}`,
    name,
    role,
  };
}
