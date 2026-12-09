import { useState, useEffect } from "react";
import { useStore } from "@nanostores/react";
import {
  $isCartOpen,
  closeCart,
  updateCartQty,
  removeFromCart,
} from "./cartStore";
import { useHydratedCart } from "./useHydratedCart";
import type { Product } from "@/types/product";
import type { Cosmetic } from "@/types/cosmetic";
import type { CartLine } from "@/types/cart";
import { buildCartWhatsAppUrl } from "@/features/whatsapp/whatsapp";
import { formatPrice } from "@/lib/formatters";
import Icon from "@/components/ui/Icon";

interface Props {
  phone?: string;
}

function renderCartVariantTag(line: CartLine) {
  if (line.kind === "cosmetico") {
    return (
      <span className="cart-bottle-tag">
        {line.category || "Cosmético"}
      </span>
    );
  }
  const cleanSize = line.size.replace(/\(decant\)/i, "").trim();
  if (line.size.toLowerCase().includes("decant")) {
    return (
      <span className="cart-decant-tag">
        <Icon name="decant" size={12} /> Decant {cleanSize}
      </span>
    );
  }
  return <span className="cart-bottle-tag">Frasco {cleanSize}</span>;
}

export default function CartDrawer({ phone }: Readonly<Props>) {
  const cart = useHydratedCart();
  const isOpen = useStore($isCartOpen);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [allCosmetics, setAllCosmetics] = useState<Cosmetic[]>([]);

  useEffect(() => {
    void Promise.all([
      fetch("/api/products")
        .then((res) => (res.ok ? res.json() : []))
        .catch(() => []),
      fetch("/api/cosmetics")
        .then((res) => (res.ok ? res.json() : []))
        .catch(() => []),
    ]).then(([productsData, cosmeticsData]) => {
      setAllProducts(Array.isArray(productsData) ? productsData : []);
      setAllCosmetics(Array.isArray(cosmeticsData) ? cosmeticsData : []);
    });
  }, []);

  const lines: CartLine[] = cart
    .map((item): CartLine | null => {
      const kind = item.kind || "perfume";

      if (kind === "cosmetico") {
        const cosmetic = allCosmetics.find((c) => c.id === item.id);
        if (!cosmetic) return null;
        return {
          ...item,
          kind: "cosmetico",
          name: cosmetic.name,
          brand: cosmetic.brand,
          image: cosmetic.image,
          slug: cosmetic.slug,
          category: cosmetic.category,
          price: cosmetic.price,
          cosmetic,
        };
      }

      const product = allProducts.find((p) => p.id === item.id);
      if (!product) return null;
      const cleanTarget = item.size.replace(/\(decant\)/i, "").trim();
      const variant =
        product.variants.find((v) => v.size === item.size) ||
        product.variants.find(
          (v) => v.size.replace(/\(decant\)/i, "").trim() === cleanTarget,
        ) ||
        product.variants[0];

      return {
        ...item,
        kind: "perfume",
        name: product.name,
        brand: product.brand,
        image: product.image,
        slug: product.slug,
        price: variant ? variant.price : 0,
        product,
      };
    })
    .filter((line): line is CartLine => line !== null);

  const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const handleSendWhatsApp = () => {
    const url = buildCartWhatsAppUrl(lines, total, phone);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <aside className={`cart-drawer ${isOpen ? "open" : ""}`} aria-label="Carrito de compras">
        <div className="cart-head">
          <div>
            <small>Tu selección</small>
            <h2>
              Carrito <span>({totalCount})</span>
            </h2>
          </div>
          <button onClick={closeCart} aria-label="Cerrar carrito" type="button">
            <Icon name="close" />
          </button>
        </div>

        {!lines.length ? (
          <div className="empty-cart">
            <Icon name="bag" size={42} />
            <h3>Tu carrito está vacío</h3>
            <p>Descubre fragancias y cosméticos que harán inolvidable cada momento.</p>
            <button className="btn btn-gold" onClick={closeCart} type="button">
              Explorar selección
            </button>
          </div>
        ) : (
          <>
            <div className="cart-lines">
              {lines.map((line) => (
                <article key={`${line.kind}-${line.id}-${line.size}`}>
                  <img src={line.image} alt={line.name} />
                  <div>
                    <small>{line.brand}</small>
                    <h3>{line.name}</h3>
                    <div className="cart-line-variant">
                      {renderCartVariantTag(line)}
                    </div>
                    <div className="cart-line-bottom">
                      <div className="qty">
                        <button
                          onClick={() =>
                            updateCartQty(line.id, line.size, -1, line.kind)
                          }
                          aria-label="Disminuir cantidad"
                          type="button"
                        >
                          <Icon name="minus" size={14} />
                        </button>
                        <span>{line.qty}</span>
                        <button
                          onClick={() =>
                            updateCartQty(line.id, line.size, 1, line.kind)
                          }
                          aria-label="Aumentar cantidad"
                          type="button"
                        >
                          <Icon name="plus" size={14} />
                        </button>
                      </div>
                      <strong>{formatPrice(line.price * line.qty)}</strong>
                    </div>
                  </div>
                  <button
                    className="remove"
                    onClick={() =>
                      removeFromCart(line.id, line.size, line.kind)
                    }
                    aria-label="Eliminar producto"
                    type="button"
                  >
                    <Icon name="trash" size={17} />
                  </button>
                </article>
              ))}
            </div>

            <div className="cart-summary">
              <div>
                <span>Subtotal</span>
                <strong>{formatPrice(total)}</strong>
              </div>
              <p>
                El costo de envío se coordina por WhatsApp.{" "}
                <a
                  href="/envios"
                  onClick={closeCart}
                  style={{ color: "var(--gold-deep)", textDecoration: "underline" }}
                >
                  Ver políticas de envío
                </a>
              </p>
              <button
                className="btn btn-gold full"
                onClick={handleSendWhatsApp}
                type="button"
              >
                <Icon name="whatsapp" size={18} /> Enviar pedido por WhatsApp
              </button>
              <button className="continue-link" onClick={closeCart} type="button">
                Seguir comprando
              </button>
            </div>
          </>
        )}
      </aside>

      {isOpen && (
        <button
          className="scrim"
          onClick={closeCart}
          aria-label="Cerrar carrito"
          type="button"
        />
      )}
    </>
  );
}
