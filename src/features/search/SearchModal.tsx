import { useState, useMemo, useEffect, useRef } from "react";
import { useStore } from "@nanostores/react";
import { $isSearchOpen, closeSearch } from "@/features/cart/cartStore";
import type { Product } from "@/types/product";
import type { Cosmetic } from "@/types/cosmetic";
import { formatPrice } from "@/lib/formatters";
import Icon from "@/components/ui/Icon";

interface SearchSuggestion {
  key: string;
  href: string;
  image: string;
  name: string;
  subtitle: string;
  price: number;
  searchText: string;
}

export default function SearchModal() {
  const isOpen = useStore($isSearchOpen);
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [cosmetics, setCosmetics] = useState<Cosmetic[]>([]);
  const [loaded, setLoaded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      if (!loaded) {
        void Promise.all([
          fetch("/api/products")
            .then((res) => (res.ok ? res.json() : []))
            .catch(() => []),
          fetch("/api/cosmetics")
            .then((res) => (res.ok ? res.json() : []))
            .catch(() => []),
        ]).then(([productsData, cosmeticsData]) => {
          setProducts(Array.isArray(productsData) ? productsData : []);
          setCosmetics(Array.isArray(cosmeticsData) ? cosmeticsData : []);
          setLoaded(true);
        });
      }
    } else {
      setQuery("");
    }
  }, [isOpen, loaded]);

  const suggestions = useMemo<SearchSuggestion[]>(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();

    const perfumeItems: SearchSuggestion[] = products.map((p) => {
      const subtitle = p.concentration
        ? `${p.brand} · ${p.concentration}`
        : p.brand;
      return {
        key: `perfume-${p.id}`,
        href: `/perfumes/${p.slug}`,
        image: p.image,
        name: p.name,
        subtitle,
        price: p.variants[0]?.price || 0,
        searchText: `${p.brand} ${p.name} ${p.concentration || ""}`.toLowerCase(),
      };
    });

    const cosmeticItems: SearchSuggestion[] = cosmetics.map((c) => ({
      key: `cosmetic-${c.id}`,
      href: `/cosmeticos/${c.slug}`,
      image: c.image,
      name: c.name,
      subtitle: `${c.brand} · Cosmético · ${c.category}`,
      price: c.price,
      searchText: `${c.brand} ${c.name} ${c.category} cosmetico`.toLowerCase(),
    }));

    return [...perfumeItems, ...cosmeticItems]
      .filter((item) => item.searchText.includes(q))
      .slice(0, 6);
  }, [query, products, cosmetics]);

  return (
    <>
      <div
        className={`search-panel ${isOpen ? "open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Búsqueda en Maison"
      >
        <div className="search-heading">
          <span>Buscar en Maison</span>
          <button onClick={closeSearch} aria-label="Cerrar búsqueda" type="button">
            <Icon name="close" />
          </button>
        </div>

        <div className="search-field">
          <Icon name="search" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca perfumes o cosméticos por nombre o marca..."
          />
        </div>

        {query.trim() !== "" && (
          <div className="suggestions">
            <p>{suggestions.length} sugerencias</p>
            {suggestions.map((item) => (
              <a
                key={item.key}
                href={item.href}
                onClick={closeSearch}
                className="suggestion-item"
              >
                <img src={item.image} alt={item.name} />
                <span>
                  <small>{item.subtitle}</small>
                  {item.name}
                </span>
                <strong>{formatPrice(item.price)}</strong>
              </a>
            ))}
            {!suggestions.length && (
              <div className="no-suggestion">
                Sin coincidencias. Prueba con otra búsqueda.
              </div>
            )}
          </div>
        )}
      </div>

      {isOpen && (
        <button
          className="scrim"
          onClick={closeSearch}
          aria-label="Cerrar búsqueda"
          type="button"
        />
      )}
    </>
  );
}
