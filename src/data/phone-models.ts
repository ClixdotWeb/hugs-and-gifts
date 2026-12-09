/**
 * Phones we make cases for, by brand. Each model id is also the case product's size id, so
 * /product/<case>?model=<id> opens the case for that phone. Add models here as they launch.
 */
export interface PhoneBrand {
  id: string;
  name: string;
  models: { id: string; name: string; isNew?: boolean }[];
}

const m = (brand: string, names: string[], newCount = 0) =>
  names.map((name, i) => ({ id: `${brand}-${name.toLowerCase().replace(/\+/g, "-plus").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`, name, isNew: i < newCount }));

export const PHONE_BRANDS: PhoneBrand[] = [
  {
    id: "apple",
    name: "Apple",
    models: [
      ...m("iphone", ["17 Pro Max", "17 Pro", "17 Air", "17", "16 Pro Max", "16 Pro", "16 Plus", "16", "16e", "15 Pro Max"], 4).map((x) => ({ ...x, name: `iPhone ${x.name}` })),
      // kept from the original catalogue (cart lines use these ids)
      { id: "iphone-15-pro", name: "iPhone 15 Pro" },
      { id: "iphone-15", name: "iPhone 15" },
      ...m("iphone", ["15 Plus", "14 Pro Max", "14 Pro", "14 Plus", "14", "13 Pro Max", "13 Pro", "13", "13 Mini", "12", "11"]).map((x) => ({ ...x, name: `iPhone ${x.name}` })),
    ],
  },
  {
    id: "samsung",
    name: "Samsung",
    models: [
      ...m("galaxy", ["S25 Ultra", "S25+", "S25"], 3).map((x) => ({ ...x, name: `Galaxy ${x.name}` })),
      { id: "galaxy-s24", name: "Galaxy S24" },
      ...m("galaxy", ["S24 Ultra", "S24 FE", "A56", "A36", "A16", "M35", "F55", "Z Flip 6"]).map((x) => ({ ...x, name: `Galaxy ${x.name}` })),
    ],
  },
  {
    id: "oneplus",
    name: "OnePlus",
    models: [
      ...m("oneplus", ["13", "13R"], 2).map((x) => ({ ...x, name: `OnePlus ${x.name}` })),
      { id: "oneplus-12", name: "OnePlus 12" },
      ...m("oneplus", ["12R", "Nord 4", "Nord CE 4", "Nord CE 4 Lite", "11R"]).map((x) => ({ ...x, name: `OnePlus ${x.name}` })),
    ],
  },
  {
    id: "google",
    name: "Google",
    models: [
      ...m("pixel", ["9 Pro XL", "9 Pro", "9", "9a"], 2).map((x) => ({ ...x, name: `Pixel ${x.name}` })),
      { id: "pixel-8", name: "Pixel 8" },
      ...m("pixel", ["8 Pro", "8a", "7a"]).map((x) => ({ ...x, name: `Pixel ${x.name}` })),
    ],
  },
  { id: "redmi", name: "Redmi", models: m("redmi", ["Note 14 Pro+", "Note 14 Pro", "Note 14", "Note 13 Pro", "13C", "14C"], 2).map((x) => ({ ...x, name: `Redmi ${x.name}` })) },
  { id: "xiaomi", name: "Xiaomi", models: m("xiaomi", ["15", "14 Ultra", "14", "14 Civi"], 1).map((x) => ({ ...x, name: `Xiaomi ${x.name}` })) },
  { id: "poco", name: "Poco", models: m("poco", ["F7", "X7 Pro", "X7", "M7 Pro", "M6"], 1).map((x) => ({ ...x, name: `Poco ${x.name}` })) },
  { id: "vivo", name: "Vivo", models: m("vivo", ["X200 Pro", "X200", "V50", "V40", "T4", "Y300"], 2).map((x) => ({ ...x, name: `Vivo ${x.name}` })) },
  { id: "iqoo", name: "iQOO", models: m("iqoo", ["13", "Neo 10R", "Z10", "Z9"], 1).map((x) => ({ ...x, name: `iQOO ${x.name}` })) },
  { id: "oppo", name: "Oppo", models: m("oppo", ["Find X8", "Reno 13 Pro", "Reno 13", "Reno 12", "F29", "A5 Pro"], 2).map((x) => ({ ...x, name: `Oppo ${x.name}` })) },
  { id: "realme", name: "Realme", models: m("realme", ["GT 7 Pro", "14 Pro+", "14 Pro", "13", "Narzo 80", "C75"], 2).map((x) => ({ ...x, name: `Realme ${x.name}` })) },
  { id: "nothing", name: "Nothing", models: m("nothing", ["Phone (3)", "Phone (3a)", "Phone (2a)", "CMF Phone 2 Pro"], 2).map((x) => ({ ...x, name: `Nothing ${x.name}` })) },
  { id: "motorola", name: "Motorola", models: m("moto", ["Edge 60 Pro", "Edge 50 Pro", "G85", "G64"], 1).map((x) => ({ ...x, name: `Moto ${x.name}` })) },
];

export const ALL_PHONE_MODELS = PHONE_BRANDS.flatMap((b) => b.models.map((x) => ({ ...x, brand: b.id, brandName: b.name })));
export const brandOfModel = (id: string) => ALL_PHONE_MODELS.find((x) => x.id === id)?.brand;
