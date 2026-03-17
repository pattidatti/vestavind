export interface ItemData {
  id: string;
  name: string;
  basePrice: number;
  weight: number; // lasteenheter per stk
  description: string;
}

export const ITEMS: ItemData[] = [
  {
    id: "korn",
    name: "Korn",
    basePrice: 10,
    weight: 1,
    description: "Grunnleggende matvare. Høy etterspørsel i nordlige byer.",
  },
  {
    id: "fisk",
    name: "Fisk",
    basePrice: 8,
    weight: 1,
    description: "Fersk fangst fra havet. Billig ved kysten, dyrt innlands.",
  },
  {
    id: "tømmer",
    name: "Tømmer",
    basePrice: 15,
    weight: 2,
    description: "Nødvendig for skipsbygging og konstruksjon.",
  },
  {
    id: "malm",
    name: "Malm",
    basePrice: 20,
    weight: 3,
    description: "Jernmalm fra gruvene. Tungt men verdifullt.",
  },
  {
    id: "tekstil",
    name: "Tekstil",
    basePrice: 12,
    weight: 1,
    description: "Stoff og klær. Lett og alltid etterspurt.",
  },
];

export function getItem(id: string): ItemData | undefined {
  return ITEMS.find((item) => item.id === id);
}
