/** The van's few retail shelves. What's on them, and the price, comes from the stock list in /admin. */
export const SHELVES = [
  { id: "care", name: "Everyday spares", body: "Tubes, sealant, plugs, chain lube and brake pads. Once we've seen your bike, we can tell you which ones suit it." },
  { id: "fuel", name: "Ride fuel", body: "Gels, bars and drink mix, for today's ride or the next long one." },
  { id: "bags", name: "Packs and bags", body: "A small display of riding packs, hip packs and saddle bags. Try one on before you decide." },
  { id: "kit", name: "Tools and lights", body: "Multi-tools, mini pumps and lights that earn their place in a pocket." },
] as const;

export type ShelfId = (typeof SHELVES)[number]["id"];

export const SHELF_IDS = SHELVES.map((s) => s.id) as [ShelfId, ...ShelfId[]];

/** The only parts of a stock item customers see. */
export interface ShelfItem {
  id: string;
  name: string;
  about: string;
  pence: number;
  shelf: ShelfId;
}
