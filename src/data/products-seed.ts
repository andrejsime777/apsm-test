export type ProductSeed = {
  slug: string;
  name: string;
  type: "plastic" | "metal" | "sticker" | "stand" | "website";
  price: number;
  oldPrice?: number | null;
  description: string;
  images: string[];
  customizable: boolean;
  designer: "card" | "metal-card" | "sticker" | "stand" | "none";
  shortDescription: string;
  featured: boolean;
  sortOrder: number;
};

export const productsSeed: ProductSeed[] = [
  {
    slug: "smart-kartichka",
    name: "SMART картичка",
    type: "plastic",
    price: 899,
    oldPrice: 1199.00,
    description:
      "Класична PVC SMART картичка со вграден NFC чип. Со едно допирање до телефон, ги споделувате вашите контакт информации, социјални мрежи, веб сајт и многу повеќе. Целосно персонализирана - дизајн, бои, лого и текст по ваш избор.",
    images: ["/uploads/products/pvc_card.webp", "/uploads/products/pvc.webp", "/uploads/products/pvc.png", "/uploads/products/pvc-back.png", "/uploads/products/q.jpg"],
    customizable: true,
    designer: "card",
    shortDescription: "PVC картичка со NFC чип и QR код",
    featured: true,
    sortOrder: 1,
  },
  {
    slug: "metalna-smart-kartichka",
    name: "Метална SMART Картичка",
    type: "metal",
    price: 1799,
    description:
      "Премиум метална SMART картичка изработена од брушен нерѓосувачки челик со гравирано лого. Издржлива, елегантна и препознатлива - вистински премиум статусен симбол со целата моќ на NFC технологијата.",
    images: ["/uploads/products/metal_card.webp", "/uploads/products/q-1.jpg"],
    customizable: true,
    designer: "metal-card",
    shortDescription: "Премиум метал со гравирано лого",
    featured: true,
    sortOrder: 2,
  },
  {
    slug: "smart-stikeri",
    name: "SMART Стикери",
    type: "sticker",
    price: 149,
    oldPrice: 299.00,
    description:
      "Компактни NFC стикери кои можат да се залепат на телефон, лаптоп, витрина или производ. Идеални за брзо споделување на профил, мени, WiFi лозинка или промотивна страница со едно тапнување.",
    images: ["/uploads/products/nfc_stickers.jpg"],
    customizable: true,
    designer: "sticker",
    shortDescription: "Круг, квадрат или заоблени форми",
    featured: true,
    sortOrder: 3,
  },
  {
    slug: "smart-table-stand",
    name: "SMART Table Stand",
    type: "stand",
    price: 2499,
    oldPrice: 2999.00,
    description:
      "Елегантен акрилен NFC сталак за маса, идеален за реception, ресторани и канцеларии. Гостите тапнуваат со телефон и веднаш добиваат пристап до мени, контакт или дигитален профил на бизнисот.",
    images: ["/uploads/products/nfc_stand.webp"],
    customizable: true,
    designer: "stand",
    shortDescription: "Акрилен NFC сталак за маса",
    featured: true,
    sortOrder: 4,
  },
  {
    slug: "aps-profil-sajt",
    name: "APS Профил Сајт",
    type: "website",
    price: 3999,
    description:
      "Персонализиран веб профил (микро-сајт) за вашиот бизнис или бренд, поврзан директно со вашата SMART картичка. Го добивате целосно управување преку вашиот кориснички профил - додадете лого, услуги, контакти и социјални мрежи.",
    images: ["/images/about-hero.jpg"],
    customizable: false,
    designer: "none",
    shortDescription: "Твој дигитален профил на aps-m.net",
    featured: true,
    sortOrder: 5,
  },
];
