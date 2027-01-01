// The six things a new client can ask for, used by the homepage tiles and
// the quick-question quote start. `links` point at real catalogue
// categories (names as they appear in the live supplier feed). If a
// category is ever renamed, the catalogue falls back to searching for it.

export type Need = {
  id: string;
  title: string;
  hint: string;
  onProduct: boolean; // is there an item for a logo to go on?
  links: { label: string; category: string }[];
};

export const NEEDS: Need[] = [
  {
    id: "wear",
    title: "Uniforms and teamwear",
    hint: "Golf shirts, tees, hoodies",
    onProduct: true,
    links: [
      { label: "Golf shirts", category: "Golf Shirts" },
      { label: "T-shirts", category: "T-Shirts" },
      { label: "Hoodies", category: "Hoodies" },
      { label: "Jackets", category: "Jackets" },
      { label: "Caps", category: "Caps" },
    ],
  },
  {
    id: "gift",
    title: "Gifts and promo products",
    hint: "Bottles, bags, notebooks",
    onProduct: true,
    links: [
      { label: "Bottles", category: "Bottles" },
      { label: "Backpacks", category: "Backpacks" },
      { label: "Notebooks", category: "A5 Notebooks" },
      { label: "Mugs", category: "Mugs" },
      { label: "Power banks", category: "Power Banks" },
    ],
  },
  {
    id: "sign",
    title: "Banners and signage",
    hint: "Flags, banners, vehicle wraps",
    onProduct: true,
    links: [
      { label: "Sharkfin banners", category: "Single-Sided Sharkfin Banners" },
      { label: "Pull-up banners", category: "Single-Sided Pull-Up Banners" },
      { label: "PVC banners", category: "PVC Banners" },
      { label: "Gazebos", category: "3m x 3m Sublimated Gazebos" },
    ],
  },
  { id: "pack", title: "Print and packaging", hint: "Labels, boxes, stationery", onProduct: true, links: [] },
  { id: "event", title: "An event or activation", hint: "Staging, sound, DJ, branding", onProduct: false, links: [] },
  { id: "media", title: "Design, photo or video", hint: "Brand identity, films, reels", onProduct: false, links: [] },
];

export const QUANTITY_SIZES = ["Under 25", "25 to 99", "100 to 249", "250 or more", "Not sure yet"];
export const JOB_SIZES = ["Small job", "Medium job", "Big job", "Not sure yet"];
export const TIMINGS = ["Within 2 weeks", "This month", "Next month or later", "No date yet"];

export function findNeed(id: string | null | undefined): Need | undefined {
  return NEEDS.find((n) => n.id === id);
}
