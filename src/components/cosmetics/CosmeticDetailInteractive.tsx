import { useState } from "react";
import type { Cosmetic } from "@/types/cosmetic";
import { addToCart } from "@/features/cart/cartStore";
import { buildCosmeticInquiryWhatsAppUrl } from "@/features/whatsapp/whatsapp";
import { formatPrice, formatDiscount } from "@/lib/formatters";
import ProductGallery from "@/components/ui/ProductGallery";
import ProductPurchaseActions from "@/components/ui/ProductPurchaseActions";

interface Props {
  cosmetic: Cosmetic;
  phone?: string;
}

export default function CosmeticDetailInteractive({
  cosmetic,
  phone,
}: Readonly<Props>) {
  const [selectedImage, setSelectedImage] = useState(cosmetic.image);
  const [qty, setQty] = useState(1);

  const discount = formatDiscount(cosmetic.price, cosmetic.oldPrice);

  const handleAddToCart = () => {
    addToCart(cosmetic.id, "Única", qty, cosmetic.name, "cosmetico");
  };

  const handleWhatsAppInquiry = () => {
    const url = buildCosmeticInquiryWhatsAppUrl(cosmetic, phone);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <section className="detail-grid">
      <ProductGallery
        gallery={cosmetic.gallery}
        selectedImage={selectedImage}
        onSelectImage={setSelectedImage}
        alt={`${cosmetic.brand} ${cosmetic.name}`}
      />

      <div className="detail-copy">
        <p className="brand">{cosmetic.brand}</p>
        <h1>{cosmetic.name}</h1>
        <p className="detail-type">Cosmética Selectiva · {cosmetic.category}</p>

        <div className="detail-price">
          <span>{formatPrice(cosmetic.price)}</span>
          {cosmetic.oldPrice && (
            <s className="detail-old-price">{formatPrice(cosmetic.oldPrice)}</s>
          )}
          {discount && <span className="detail-discount-badge">{discount}</span>}
        </div>

        <div className="stock">
          <i />
          <span>Disponible</span>
        </div>

        <ProductPurchaseActions
          qty={qty}
          onChangeQty={setQty}
          onAddToCart={handleAddToCart}
          onWhatsAppInquiry={handleWhatsAppInquiry}
        />
      </div>
    </section>
  );
}
