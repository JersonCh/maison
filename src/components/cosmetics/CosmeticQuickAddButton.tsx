import { addToCart } from "@/features/cart/cartStore";
import Icon from "@/components/ui/Icon";

interface Props {
  cosmeticId: number;
  cosmeticName: string;
}

export default function CosmeticQuickAddButton({
  cosmeticId,
  cosmeticName,
}: Readonly<Props>) {
  return (
    <button
      className="quick-add"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        addToCart(cosmeticId, "Única", 1, cosmeticName, "cosmetico");
      }}
      type="button"
      aria-label={`Añadir ${cosmeticName} al carrito`}
    >
      <Icon name="bag" size={17} /> Añadir al carrito
    </button>
  );
}
