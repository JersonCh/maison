import Icon from "@/components/ui/Icon";

interface Props {
  qty: number;
  onChangeQty: (nextQty: number) => void;
  onAddToCart: () => void;
  onWhatsAppInquiry: () => void;
}

export default function ProductPurchaseActions({
  qty,
  onChangeQty,
  onAddToCart,
  onWhatsAppInquiry,
}: Readonly<Props>) {
  return (
    <>
      <div className="purchase-row">
        <div className="qty large">
          <button
            type="button"
            onClick={() => onChangeQty(Math.max(1, qty - 1))}
            aria-label="Disminuir cantidad"
          >
            <Icon name="minus" />
          </button>
          <span>{qty}</span>
          <button
            type="button"
            onClick={() => onChangeQty(qty + 1)}
            aria-label="Aumentar cantidad"
          >
            <Icon name="plus" />
          </button>
        </div>
        <button
          type="button"
          className="btn btn-gold full"
          onClick={onAddToCart}
        >
          <Icon name="bag" /> Añadir al carrito
        </button>
      </div>

      <button
        type="button"
        className="btn btn-outline full whatsapp-btn"
        onClick={onWhatsAppInquiry}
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
    </>
  );
}
