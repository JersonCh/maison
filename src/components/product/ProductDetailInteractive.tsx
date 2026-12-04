import { useState } from "react";
import type { Product, ProductVariant } from "@/types/product";
import { addToCart } from "@/features/cart/cartStore";
import { buildProductInquiryWhatsAppUrl } from "@/features/whatsapp/whatsapp";
import { formatPrice, formatDiscount, getVariantOldPrice } from "@/lib/formatters";
import Icon from "@/components/ui/Icon";
import ProductGallery from "@/components/ui/ProductGallery";
import ProductPurchaseActions from "@/components/ui/ProductPurchaseActions";

interface Props {
  product: Product;
  phone?: string;
  initialSize?: string;
}

export default function ProductDetailInteractive({
  product,
  phone,
  initialSize,
}: Readonly<Props>) {
  const [selectedImage, setSelectedImage] = useState(product.image);

  // Clasificación de variantes: frascos regulares vs decants
  const frascos = product.variants.filter(
    (v) => !Boolean(v.isDecant || v.size.toLowerCase().includes("decant")),
  );
  const decants = product.variants.filter((v) =>
    Boolean(v.isDecant || v.size.toLowerCase().includes("decant")),
  );

  // Si viene una presentación filtrada desde el catálogo (?presentacion=...), respetarla
  const preselectedVariant = initialSize
    ? product.variants.find(
        (v) => v.size.trim().toLowerCase() === initialSize.trim().toLowerCase(),
      )
    : undefined;

  // Variante predeterminada: preseleccionada, o preferir frasco de 100ml/50ml si existe
  const defaultVariant =
    preselectedVariant ||
    frascos.find((v) => v.size.includes("100")) ||
    frascos.find((v) => v.size.includes("50")) ||
    frascos[0] ||
    decants[0] ||
    product.variants[0];

  const [selectedSize, setSelectedSize] = useState(
    defaultVariant?.size || "100 ml",
  );
  const [qty, setQty] = useState(1);

  const activeVariant: ProductVariant =
    product.variants.find((v) => v.size === selectedSize) ||
    product.variants.find(
      (v) =>
        v.size.replace(/\(decant\)/i, "").trim() ===
        selectedSize.replace(/\(decant\)/i, "").trim(),
    ) ||
    defaultVariant || { size: "100 ml", price: 0 };

  const activeOldPrice = getVariantOldPrice(product, activeVariant);
  const activeDiscount = formatDiscount(activeVariant.price, activeOldPrice);

  const handleAddToCart = () => {
    addToCart(product.id, selectedSize, qty, product.name);
  };

  const handleWhatsAppInquiry = () => {
    const url = buildProductInquiryWhatsAppUrl(product, selectedSize, phone);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <section className="detail-grid">
      {/* Galería de imágenes */}
      <ProductGallery
        gallery={product.gallery}
        selectedImage={selectedImage}
        onSelectImage={setSelectedImage}
        alt={`${product.brand} ${product.name}`}
      />

      {/* Información y acciones */}
      <div className="detail-copy">
        <p className="brand">{product.brand}</p>
        <h1>{product.name}</h1>
        <p className="detail-type">Eau de Parfum · {product.gender}</p>

        <div className="detail-price">
          <span>{formatPrice(activeVariant.price)}</span>
          {activeOldPrice && (
            <s className="detail-old-price">{formatPrice(activeOldPrice)}</s>
          )}
          {activeDiscount && (
            <span className="detail-discount-badge">{activeDiscount}</span>
          )}
        </div>
        <p className="detail-description">{product.description}</p>

        <div className="stock">
          <i />
          <span>Disponible</span>
        </div>

        {/* Variantes de presentación */}
        <div className="option-block">
          {/* Fila 1: Frascos completos */}
          {frascos.length > 0 && (
            <div className="presentation-row">
              <div className="option-header">
                <label>{decants.length > 0 ? "Frasco" : "Presentación"}</label>
                <span>Caja sellada</span>
              </div>
              <div className="variant-pills">
                {frascos.map((v) => {
                  const isSelected = selectedSize === v.size;
                  const displaySize = v.size.replace(/\(decant\)/i, "").trim();
                  return (
                    <button
                      type="button"
                      key={v.size}
                      className={isSelected ? "active" : ""}
                      onClick={() => setSelectedSize(v.size)}
                    >
                      {displaySize}
                      <small>{formatPrice(v.price)}</small>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Fila 2: Decants (SOLO si el perfume tiene decants registrados) */}
          {decants.length > 0 && (
            <div className={`presentation-row ${frascos.length > 0 ? "decants-group" : ""}`}>
              <div className="option-header">
                <label className="decants-header-label">
                  <Icon name="decant" size={13} /> Decants
                </label>
                <span>Atomizador de vidrio</span>
              </div>
              <div className="variant-pills">
                {decants.map((v) => {
                  const isSelected = selectedSize === v.size;
                  const cleanSize = v.size.replace(/\(decant\)/i, "").trim();
                  return (
                    <button
                      type="button"
                      key={v.size}
                      className={isSelected ? "active" : ""}
                      onClick={() => setSelectedSize(v.size)}
                    >
                      Decant {cleanSize}
                      <small>{formatPrice(v.price)}</small>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Selector de cantidad, WhatsApp y garantías */}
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
