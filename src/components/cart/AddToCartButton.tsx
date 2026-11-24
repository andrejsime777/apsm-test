"use client";

import { useState } from "react";
import { useCart } from "./CartContext";
import { useI18n } from "@/i18n/I18nContext";
import Icon from "../Icon";

export default function AddToCartButton({
  product,
}: {
  product: { id: number; slug: string; name: string; price: string | number; images: string[] };
}) {
  const { addItem } = useCart();
  const { t } = useI18n();
  const [added, setAdded] = useState(false);

  return (
    <button
      className="btn btn-primary btn-block"
      onClick={() => {
        addItem({
          productId: product.id,
          slug: product.slug,
          name: product.name,
          price: Number(product.price),
          image: product.images[0] || "",
          quantity: 1,
          design: null,
        });
        setAdded(true);
        setTimeout(() => setAdded(false), 1800);
      }}
    >
      {added ? (
        <>
          <Icon name="check" size={18} /> {t("products_added_to_cart")}
        </>
      ) : (
        <>
          <Icon name="cart" size={18} /> {t("products_add_to_cart")}
        </>
      )}
    </button>
  );
}
