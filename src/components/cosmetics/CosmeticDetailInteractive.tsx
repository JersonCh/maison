import { useState } from "react";
import type { Cosmetic } from "@/types/cosmetic";
import { addToCart } from "@/features/cart/cartStore";
import { buildCosmeticInquiryWhatsAppUrl } from "@/features/whatsapp/whatsapp";
import { formatPrice, formatDiscount } from "@/lib/formatters";
import Icon from "@/components/ui/Icon";

interface Props {
  cosmetic: Cosmetic;
  phone?: string;
}

export default function CosmeticDetailInteractive({ cosmetic, phone }: Props) {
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
      <div className="gallery">
        <div className="thumbs">
          {cosmetic.gallery.map((img, i) => (
            <button
              type="button"
              className={selectedImage === img ? "active" : ""}
              onClick={() => setSelectedImage(img)}
              key={`${img}-${i}`}
              aria-label={`Ver imagen ${i + 1}`}
            >
              <img
                src={img}
                alt=""
                width="80"
                height="80"
                loading="lazy"
                decoding="async"
              />
            </button>
          ))}
        </div>
        <div className="main-image">
          <span>Original garantizado</span>
          <img
            src={selectedImage}
            alt={`${cosmetic.brand} ${cosmetic.name}`}
            width="600"
            height="600"
            decoding="async"
          />
        </div>
      </div>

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

        <div className="purchase-row">
          <div className="qty large">
            <button
              type="button"
              onClick={() => setQty(Math.max(1, qty - 1))}
              aria-label="Disminuir cantidad"
            >
              <Icon name="minus" />
            </button>
            <span>{qty}</span>
            <button
              type="button"
              onClick={() => setQty(qty + 1)}
              aria-label="Aumentar cantidad"
            >
              <Icon name="plus" />
            </button>
          </div>
          <button
            type="button"
            className="btn btn-gold full"
            onClick={handleAddToCart}
          >
            <Icon name="bag" /> Añadir al carrito
          </button>
        </div>

        <button
          type="button"
          className="btn btn-outline full whatsapp-btn"
          onClick={handleWhatsAppInquiry}
        >
          <Icon name="whatsapp" size={18} /> Consultar por WhatsApp
        </button>

        <div className="detail-assurances">
          <span>
            <Icon name="check" /> Producto original
          </span>
          <span>
            <Icon name="check" size={14} /> Asesoría personalizada
          </span>
          <a href="/envios" className="assurance-shipping-link">
            <Icon name="truck" size={14} /> Envíos los jueves a todo el Perú ↗
          </a>
        </div>
      </div>
    </section>
  );
}
