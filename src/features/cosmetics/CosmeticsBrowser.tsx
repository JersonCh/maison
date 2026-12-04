import { useState, useMemo, useEffect } from "react";
import {
  COSMETIC_CATEGORIES,
  obtenerEtiquetaCosmeticoTexto,
  type Cosmetic,
} from "@/types/cosmetic";
import { formatPrice, formatDiscount } from "@/lib/formatters";
import { addToCart } from "@/features/cart/cartStore";
import { generarPaginasVisibles } from "@/lib/pagination";
import Icon from "@/components/ui/Icon";
import FilterSelect, { type FilterSelectOption } from "@/components/ui/FilterSelect";

const SORT_OPTIONS: FilterSelectOption[] = [
  { value: "relevance", label: "Relevancia" },
  { value: "low", label: "Menor precio" },
  { value: "high", label: "Mayor precio" },
  { value: "recent", label: "Más recientes" },
];

interface Props {
  initialCosmetics: Cosmetic[];
  initialCategory?: string;
  initialBrand?: string;
  initialQuery?: string;
  initialPage?: number;
}

const ITEMS_PER_PAGE = 9;

export default function CosmeticsBrowser({
  initialCosmetics,
  initialCategory = "",
  initialBrand = "",
  initialQuery = "",
  initialPage = 1,
}: Props) {
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [brand, setBrand] = useState(initialBrand);
  const [sort, setSort] = useState("relevance");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(initialPage);

  const { globalMinPrice, globalMaxPrice } = useMemo(() => {
    if (!initialCosmetics.length) {
      return { globalMinPrice: 50, globalMaxPrice: 500 };
    }
    let min = Infinity;
    let max = -Infinity;
    for (const c of initialCosmetics) {
      if (c.price < min) min = c.price;
      if (c.price > max) max = c.price;
    }
    const computedMin = Math.max(0, Math.floor(min / 10) * 10);
    const computedMax = Math.ceil(max / 10) * 10;
    return {
      globalMinPrice: computedMin,
      globalMaxPrice: Math.max(computedMax, computedMin + 10),
    };
  }, [initialCosmetics]);

  const [maxPrice, setMaxPrice] = useState(globalMaxPrice);

  useEffect(() => {
    setMaxPrice(globalMaxPrice);
  }, [globalMaxPrice]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setSearch(searchInput);
      setCurrentPage(1);
    }, 280);
    return () => clearTimeout(handler);
  }, [searchInput]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (category) params.set("tipo", category);
    if (brand) params.set("marca", brand);
    if (search.trim()) params.set("q", search.trim());
    if (currentPage > 1) params.set("pagina", String(currentPage));
    const qs = params.toString();
    const nextUrl = qs ? `/cosmeticos?${qs}` : "/cosmeticos";
    window.history.replaceState(null, "", nextUrl);
  }, [category, brand, search, currentPage]);

  const availableCategories = useMemo(() => {
    const present = new Set<string>(
      initialCosmetics.map((c) => c.category),
    );
    if (category) {
      present.add(category);
    }
    return COSMETIC_CATEGORIES.filter((cat) => present.has(cat));
  }, [initialCosmetics, category]);

  const brands = useMemo(() => {
    return Array.from(
      new Set(initialCosmetics.map((c) => c.brand.trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b));
  }, [initialCosmetics]);

  const brandOptions = useMemo<FilterSelectOption[]>(
    () => [
      { value: "", label: "Todas" },
      ...brands.map((b) => ({ value: b, label: b })),
    ],
    [brands],
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const result = initialCosmetics.filter((c) => {
      const matchesQuery =
        !q ||
        `${c.brand} ${c.name} ${c.category} ${c.description}`
          .toLowerCase()
          .includes(q);
      const matchesCat =
        !category || c.category.toLowerCase() === category.toLowerCase();
      const matchesBrand =
        !brand || c.brand.toLowerCase() === brand.toLowerCase();
      const matchesPrice = c.price <= maxPrice;

      return matchesQuery && matchesCat && matchesBrand && matchesPrice;
    });

    if (sort === "low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sort === "high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sort === "recent") {
      result.sort((a, b) => b.id - a.id);
    } else {
      result.sort(
        (a, b) =>
          Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
          b.id - a.id,
      );
    }

    return result;
  }, [initialCosmetics, search, category, brand, maxPrice, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endIndex = Math.min(currentPage * ITEMS_PER_PAGE, filtered.length);

  const cambiarPagina = (nuevaPagina: number) => {
    if (nuevaPagina < 1 || nuevaPagina > totalPages || nuevaPagina === currentPage) {
      return;
    }
    setCurrentPage(nuevaPagina);
    if (typeof window !== "undefined") {
      const el =
        document.querySelector(".catalog-toolbar") ||
        document.querySelector(".catalog-layout");
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategory("");
    setBrand("");
    setMaxPrice(globalMaxPrice);
    setCurrentPage(1);
  };

  const hasActiveFilters = Boolean(
    search || category || brand || maxPrice < globalMaxPrice,
  );

  const renderEmptyState = () => {
    if (initialCosmetics.length === 0) {
      return (
        <div className="empty-state">
          <Icon name="sparkles" size={38} />
          <h3>Colección en Curaduría</h3>
          <p>
            Nuestra selección de alta cosmética estará disponible muy pronto.
            Mientras tanto, puedes consultar con un asesor o explorar nuestros perfumes.
          </p>
          <a className="btn btn-gold" href="/perfumes">
            Explorar perfumes
          </a>
        </div>
      );
    }
    return (
      <div className="empty-state">
        <Icon name="search" size={38} />
        <h3>No encontramos coincidencias</h3>
        <p>Prueba ajustando los filtros o realiza otra búsqueda.</p>
        <button
          className="btn btn-gold"
          onClick={resetFilters}
          type="button"
        >
          Limpiar filtros
        </button>
      </div>
    );
  };

  return (
    <main className="catalog-page">
      <div className="catalog-intro">
        <p className="eyebrow">Cosmética Selectiva · Maison</p>
        <h1>{category ? `Cosméticos · ${category}` : "Alta Cosmética y Maquillaje"}</h1>
        <p>
          Explora nuestra cuidada selección de maquillaje y cuidado de lujo
          100% originales con asesoría personalizada y envíos a todo el Perú.
        </p>
      </div>

      <div className="catalog-toolbar">
        <div className="catalog-search">
          <Icon name="search" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar cosmético o marca"
          />
          {searchInput && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => {
                setSearchInput("");
                setSearch("");
                setCurrentPage(1);
              }}
              aria-label="Borrar búsqueda"
            >
              <Icon name="close" size={13} />
            </button>
          )}
        </div>

        <button
          className="filter-mobile"
          onClick={() => setFiltersOpen(true)}
          type="button"
        >
          <Icon name="filter" /> Filtros
          {hasActiveFilters && <span className="filter-dot-active" />}
        </button>

        <div className="sort">
          <span>Ordenar por</span>
          <FilterSelect
            variant="sort"
            align="right"
            ariaLabel="Ordenar cosméticos"
            value={sort}
            options={SORT_OPTIONS}
            onChange={(val) => {
              setSort(val);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      <div className="catalog-layout">
        <aside className={`filters ${filtersOpen ? "open" : ""}`}>
          <div className="filter-title">
            <strong>Filtros</strong>
            <button onClick={resetFilters} type="button">
              Limpiar todo
            </button>
            <button
              className="filter-close"
              onClick={() => setFiltersOpen(false)}
              type="button"
              aria-label="Cerrar filtros"
            >
              <Icon name="close" />
            </button>
          </div>

          {availableCategories.length > 0 && (
            <div className="filter-group">
              <div className="filter-group-head">
                <span>Tipo de producto</span>
                <button
                  type="button"
                  className={`size-pill size-pill-all ${category === "" ? "active" : ""}`}
                  onClick={() => {
                    setCategory("");
                    setCurrentPage(1);
                  }}
                >
                  Todos
                </button>
              </div>
              <div className="size-pills-grid">
                {availableCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`size-pill ${category === cat ? "active" : ""}`}
                    onClick={() => {
                      setCategory(category === cat ? "" : cat);
                      setCurrentPage(1);
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="filter-group">
            <label htmlFor="cosmetic-filter-brand">Marca</label>
            <FilterSelect
              id="cosmetic-filter-brand"
              value={brand}
              options={brandOptions}
              searchable
              searchPlaceholder="Buscar marca..."
              onChange={(val) => {
                setBrand(val);
                setCurrentPage(1);
              }}
            />
          </div>

          <div className="filter-group">
            <label>
              Precio máximo <strong>{formatPrice(maxPrice)}</strong>
            </label>
            <input
              type="range"
              min={globalMinPrice}
              max={globalMaxPrice}
              step="10"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(Number(e.target.value));
                setCurrentPage(1);
              }}
            />
            <div className="range-labels">
              <span>{formatPrice(globalMinPrice)}</span>
              <span>{formatPrice(globalMaxPrice)}</span>
            </div>
          </div>
        </aside>

        <div className="catalog-results">
          {hasActiveFilters && (
            <div className="active-filters">
              {category && (
                <button
                  type="button"
                  className="active-filter-chip"
                  onClick={() => {
                    setCategory("");
                    setCurrentPage(1);
                  }}
                >
                  {category} <span className="remove-x">✕</span>
                </button>
              )}
              {brand && (
                <button
                  type="button"
                  className="active-filter-chip"
                  onClick={() => {
                    setBrand("");
                    setCurrentPage(1);
                  }}
                >
                  {brand} <span className="remove-x">✕</span>
                </button>
              )}
              {maxPrice < globalMaxPrice && (
                <button
                  type="button"
                  className="active-filter-chip"
                  onClick={() => {
                    setMaxPrice(globalMaxPrice);
                    setCurrentPage(1);
                  }}
                >
                  Hasta {formatPrice(maxPrice)} <span className="remove-x">✕</span>
                </button>
              )}
              {search && (
                <button
                  type="button"
                  className="active-filter-chip"
                  onClick={() => {
                    setSearchInput("");
                    setSearch("");
                    setCurrentPage(1);
                  }}
                >
                  "{search}" <span className="remove-x">✕</span>
                </button>
              )}
              <button
                type="button"
                className="filter-clear-all"
                onClick={resetFilters}
              >
                Limpiar todo
              </button>
            </div>
          )}

          <div className="result-count">
            {filtered.length > 0 ? (
              <>
                Mostrando <strong>{startIndex}–{endIndex}</strong> de{" "}
                <strong>{filtered.length}</strong> cosméticos
                {totalPages > 1 && (
                  <span className="result-page-tag">
                    {" "}
                    · Página {currentPage} de {totalPages}
                  </span>
                )}
              </>
            ) : (
              "0 productos encontrados"
            )}
          </div>

          {paginated.length > 0 ? (
            <>
              <div className="product-grid catalog">
                {paginated.map((cosmetic) => {
                  const discount = formatDiscount(cosmetic.price, cosmetic.oldPrice);
                  const badgeLabel = obtenerEtiquetaCosmeticoTexto(cosmetic.label);
                  const cosmeticUrl = `/cosmeticos/${cosmetic.slug}`;
                  return (
                    <article className="product-card" key={cosmetic.id}>
                      <div className="product-photo">
                        {discount && <span className="sale-badge">{discount}</span>}
                        {badgeLabel && (
                          <span className="new-badge">{badgeLabel}</span>
                        )}
                        <a
                          href={cosmeticUrl}
                          aria-label={`Ver detalles de ${cosmetic.brand} ${cosmetic.name}`}
                        >
                          <img
                            src={cosmetic.image}
                            alt={`${cosmetic.brand} ${cosmetic.name}`}
                            loading="lazy"
                            decoding="async"
                            width="450"
                            height="450"
                          />
                        </a>
                        <button
                          className="quick-add"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            addToCart(
                              cosmetic.id,
                              "Única",
                              1,
                              cosmetic.name,
                              "cosmetico",
                            );
                          }}
                          type="button"
                          aria-label={`Añadir ${cosmetic.name} al carrito`}
                        >
                          <Icon name="bag" size={17} /> Añadir al carrito
                        </button>
                      </div>

                      <div className="product-copy">
                        <p className="brand">{cosmetic.brand}</p>
                        <h3>
                          <a href={cosmeticUrl}>{cosmetic.name}</a>
                        </h3>
                        <p className="meta">
                          Cosmética Selectiva · {cosmetic.category}
                        </p>
                        <div className="price-row">
                          <strong>{formatPrice(cosmetic.price)}</strong>
                          {cosmetic.oldPrice && <s>{formatPrice(cosmetic.oldPrice)}</s>}
                        </div>
                        <a className="detail-link" href={cosmeticUrl}>
                          Ver detalles <Icon name="arrow" size={16} />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <nav
                  className="pagination-container"
                  aria-label="Navegación de páginas de cosméticos"
                >
                  <div className="pagination-controls">
                    <button
                      type="button"
                      className="pagination-btn"
                      disabled={currentPage <= 1}
                      onClick={() => cambiarPagina(currentPage - 1)}
                      aria-label="Página anterior"
                    >
                      ← Anterior
                    </button>

                    <div className="pagination-numbers">
                      {generarPaginasVisibles(currentPage, totalPages).map((item) =>
                        typeof item === "number" ? (
                          <button
                            key={item}
                            type="button"
                            className={`pagination-num ${currentPage === item ? "active" : ""}`}
                            onClick={() => cambiarPagina(item)}
                            aria-label={`Ir a página ${item}`}
                            aria-current={currentPage === item ? "page" : undefined}
                          >
                            {item}
                          </button>
                        ) : (
                          <span
                            key={item}
                            className="pagination-ellipsis"
                            aria-hidden="true"
                          >
                            …
                          </span>
                        ),
                      )}
                    </div>

                    <button
                      type="button"
                      className="pagination-btn"
                      disabled={currentPage >= totalPages}
                      onClick={() => cambiarPagina(currentPage + 1)}
                      aria-label="Página siguiente"
                    >
                      Siguiente →
                    </button>
                  </div>
                </nav>
              )}
            </>
          ) : (
            renderEmptyState()
          )}
        </div>
      </div>
    </main>
  );
}
