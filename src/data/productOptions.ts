/** Shared product option lists — used by the admin form, API validation and storefront. */

export const PRODUCT_TYPES = [
  { id: "plastic", label: "Пластична картичка" },
  { id: "metal", label: "Метална картичка" },
  { id: "sticker", label: "Стикер" },
  { id: "stand", label: "Table stand" },
  { id: "website", label: "Профил сајт", hint: "Нарачката автоматски креира APS профил сајт за клиентот" },
  { id: "other", label: "Друго" },
] as const;

export const DESIGNERS = [
  { id: "card", label: "Картичка", hint: "Предна + задна страна, 85.6 × 54 mm" },
  { id: "metal-card", label: "Метална картичка", hint: "Картичка со метален изглед" },
  { id: "sticker", label: "Стикер", hint: "Една страна, избор на форма (круг / квадрат / заоблен)" },
  { id: "stand", label: "Table stand", hint: "Вертикален панел 3:4 со постамент" },
  { id: "none", label: "Без дизајнер", hint: "Директно „Додади во кошничка“" },
] as const;

export type ProductTypeId = (typeof PRODUCT_TYPES)[number]["id"];
export type DesignerId = (typeof DESIGNERS)[number]["id"];

export const PRODUCT_TYPE_IDS = PRODUCT_TYPES.map((t) => t.id) as [ProductTypeId, ...ProductTypeId[]];
export const DESIGNER_IDS = DESIGNERS.map((d) => d.id) as [DesignerId, ...DesignerId[]];

export function productTypeLabel(id: string) {
  return PRODUCT_TYPES.find((t) => t.id === id)?.label ?? "SMART продукт";
}

export function designerLabel(id: string) {
  return DESIGNERS.find((d) => d.id === id)?.label ?? id;
}
