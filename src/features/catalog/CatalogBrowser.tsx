import { useState, useMemo, useEffect } from "react";
import type { Product, ProductVariant, Gender } from "@/types/product";
import { formatPrice, formatDiscount, getVariantOldPrice } from "@/lib/formatters";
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

const GENDER_OPTIONS: FilterSelectOption[] = [
  { value: "", label: "Todos" },
  { value: "Hombre", label: "Hombre" },
  { value: "Mujer", label: "Mujer" },
  { value: "Unisex", label: "Unisex" },
];

const LINEA_OPTIONS: FilterSelectOption[] = [
  { value: "", label: "Todas las líneas" },
  { value: "disenador", label: "Diseñador (Grandes firmas)" },
  { value: "arabe", label: "Árabes (Tradición y fijación)" },
  { value: "nicho", label: "Nichos (Perfumería de autor)" },
];

const FORMATO_OPTIONS: FilterSelectOption[] = [
  { value: "", label: "Todos los formatos" },
  { value: "frasco", label: "Frascos completos (50 ml - 250 ml)" },
  { value: "decant", label: "Decants y muestras (3ml / 5ml / 10ml)" },
  { value: "tester", label: "Testers (Presentación tester)" },
];

function esVarianteDecant(v: ProductVariant): boolean {
  return Boolean(
    v.isDecant ||
    v.size.toLowerCase().includes("decant") ||
    (Number.parseFloat(v.size) <= 15 && Number.parseFloat(v.size) > 0),
  );
}

function resolverVarianteMostrada(
  product: Product,
  formato: string,
  selectedSize: string,
): ProductVariant {
  if (selectedSize) {
    const exacta = product.variants.find(
      (v) => v.size.trim().toLowerCase() === selectedSize.trim().toLowerCase(),
    );
    if (exacta) return exacta;
  }

  const frascos = product.variants.filter((v) => !esVarianteDecant(v));
  const decants = product.variants.filter((v) => esVarianteDecant(v));

  if (formato === "decant") {
    return decants[0] || product.variants[0];
  }
  return frascos[0] || product.variants[0];
}

interface Props {
  initialProducts: Product[];
  initialGender?: string;
  initialBrand?: string;
  initialTipo?: string;
  initialFormato?: string;
  initialQuery?: string;
  initialPage?: number;
}

const ITEMS_PER_PAGE = 9;

export default function CatalogBrowser({
  initialProducts,
  initialGender = "",
  initialBrand = "",
  initialTipo = "",
  initialFormato = "",
  initialQuery = "",
  initialPage = 1,
}: Props) {
  // Búsqueda inmediata en el input y búsqueda con debounce
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [search, setSearch] = useState(initialQuery);

  const [gender, setGender] = useState(initialGender);
  const [brand, setBrand] = useState(initialBrand);
  const [tipo, setTipo] = useState(initialTipo);
  const [formato, setFormato] = useState(initialFormato);
  const [selectedSize, setSelectedSize] = useState("");
  const [sort, setSort] = useState("relevance");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(initialPage);

  // 1. Cálculo dinámico de rango de precios a partir de los productos reales
  const { globalMinPrice, globalMaxPrice } = useMemo(() => {
    if (!initialProducts.length) return { globalMinPrice: 200, globalMaxPrice: 1500 };
    let min = Infinity;
    let max = -Infinity;
    for (const p of initialProducts) {
      for (const v of p.variants) {
        if (v.price < min) min = v.price;
        if (v.price > max) max = v.price;
      }
    }
    return {
      globalMinPrice: Math.max(0, Math.floor(min / 10) * 10),
      globalMaxPrice: Math.ceil(max / 10) * 10,
    };
  }, [initialProducts]);

  const [maxPrice, setMaxPrice] = useState(globalMaxPrice);

  // Inicializar maxPrice cuando se determine el globalMaxPrice
  useEffect(() => {
    setMaxPrice(globalMaxPrice);
  }, [globalMaxPrice]);

  // 2. Debounce para búsqueda (280ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearch(searchInput);
      setCurrentPage(1);
    }, 280);

    return () => clearTimeout(handler);
  }, [searchInput]);

  // 3. Obtener presentaciones agrupadas en Frascos vs Decants ordenadas por ml
  const { frascoSizes, decantSizes } = useMemo(() => {
    const frascos = new Set<string>();
    const decants = new Set<string>();
    for (const p of initialProducts) {
      for (const v of p.variants) {
        if (!v.size) continue;
        const limpio = v.size.trim();
        if (esVarianteDecant(v)) {
          decants.add(limpio);
        } else {
          frascos.add(limpio);
        }
      }
    }
    const ordenarPorMl = (a: string, b: string) =>
      (Number.parseFloat(a) || 0) - (Number.parseFloat(b) || 0);
    return {
      frascoSizes: Array.from(frascos).sort(ordenarPorMl),
      decantSizes: Array.from(decants).sort(ordenarPorMl),
    };
  }, [initialProducts]);

  // 4. Leer parámetros de URL al montar en el navegador
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const paramGender = params.get("genero") || "";
    const paramBrand = params.get("marca") || "";
    const paramTipo = params.get("tipo") || "";
    const paramFormato = params.get("formato") || "";
    const paramQuery = params.get("q") || "";
    const paramPage = Number.parseInt(params.get("pagina") || params.get("page") || "1", 10);
    const paramSize = params.get("presentacion") || "";
    const paramMaxPrice = Number.parseInt(params.get("precio_max") || "", 10);

    if (paramGender) setGender(paramGender);
    if (paramBrand) setBrand(paramBrand);
    if (paramTipo) setTipo(paramTipo);
    if (paramFormato) setFormato(paramFormato);
    if (paramQuery) {
      setSearchInput(paramQuery);
      setSearch(paramQuery);
    }
    if (!Number.isNaN(paramPage) && paramPage >= 1) setCurrentPage(paramPage);
    if (paramSize) setSelectedSize(paramSize);
    if (!Number.isNaN(paramMaxPrice) && paramMaxPrice > 0) setMaxPrice(paramMaxPrice);
  }, []);

  // 5. Sincronizar URL suavemente y actualizar enlace activo en cabecera
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (gender) params.set("genero", gender);
    if (brand) params.set("marca", brand);
    if (tipo) params.set("tipo", tipo);
    if (formato) params.set("formato", formato);
    if (search) params.set("q", search);
    if (selectedSize) params.set("presentacion", selectedSize);
    if (maxPrice < globalMaxPrice) params.set("precio_max", maxPrice.toString());
    if (currentPage > 1) params.set("pagina", currentPage.toString());

    const queryString = params.toString();
    const newRelativePath = queryString
      ? `${window.location.pathname}?${queryString}`
      : window.location.pathname;
    window.history.replaceState(null, "", newRelativePath);

    // Sincronizar navegación superior
    const navLinks = document.querySelectorAll(".site-header nav a");
    navLinks.forEach((link) => {
      const href = link.getAttribute("href") || "";
      const url = new URL(href, window.location.origin);
      const linkGender = url.searchParams.get("genero")?.toLowerCase() || "";
      const isPerfumesBase = href === "/perfumes";

      if (gender) {
        if (linkGender === gender.toLowerCase()) {
          link.classList.add("active");
        } else {
          link.classList.remove("active");
        }
      } else if (isPerfumesBase) {
        link.classList.add("active");
      }
    });
  }, [gender, brand, tipo, formato, search, selectedSize, maxPrice, currentPage, globalMaxPrice]);

  // Filtrar marcas disponibles según la línea seleccionada (Diseñador, Árabe, Nicho)
  const brands = useMemo(() => {
    let prods = initialProducts;
    if (tipo) {
      prods = prods.filter((p) => p.commercialType === tipo);
    }
    return [...new Set(prods.map((p) => p.brand))].sort((a, b) => a.localeCompare(b));
  }, [initialProducts, tipo]);

  const brandOptions = useMemo<FilterSelectOption[]>(
    () => [
      { value: "", label: "Todas" },
      ...brands.map((b) => ({ value: b, label: b })),
    ],
    [brands],
  );

  // Si cambia la línea comercial y la marca seleccionada no pertenece a ella, resetear marca
  useEffect(() => {
    if (brand && tipo) {
      const brandValida = initialProducts.some(
        (p) => p.brand.toLowerCase() === brand.toLowerCase() && p.commercialType === tipo,
      );
      if (!brandValida) {
        setBrand("");
      }
    }
  }, [tipo, brand, initialProducts]);

  // 6. Filtrado y ordenamiento de productos
  const filtered = useMemo(() => {
    const result = initialProducts.filter((p) => {
      if (!p.active) return false;
      if (
        search &&
        !`${p.brand} ${p.name} ${p.concentration || ""}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ) {
        return false;
      }
      if (gender && p.gender !== gender) return false;
      if (brand && p.brand !== brand) return false;
      if (tipo && p.commercialType !== tipo) return false;

      // Filtro de formato: Decants, Frascos y Testers
      const decantsProd = p.variants.filter((v) => esVarianteDecant(v));
      const frascosProd = p.variants.filter((v) => !esVarianteDecant(v));
      const esTester = Boolean(p.isTester || p.name.toLowerCase().includes("tester"));

      if (formato === "decant" && decantsProd.length === 0) {
        return false;
      } else if (formato === "frasco" && frascosProd.length === 0) {
        return false;
      } else if (formato === "tester" && !esTester) {
        return false;
      }

      const varianteSeleccionada = selectedSize
        ? p.variants.find(
          (v) => v.size.trim().toLowerCase() === selectedSize.trim().toLowerCase(),
        )
        : undefined;

      if (selectedSize && !varianteSeleccionada) {
        return false;
      }

      // Evaluar precio de la presentación filtrada (o el mínimo aplicable) contra maxPrice
      let precioEvaluado: number;
      if (varianteSeleccionada) {
        precioEvaluado = varianteSeleccionada.price;
      } else if (formato === "decant") {
        precioEvaluado = Math.min(...decantsProd.map((v) => v.price));
      } else if (formato === "frasco") {
        precioEvaluado = Math.min(...frascosProd.map((v) => v.price));
      } else {
        precioEvaluado = Math.min(...p.variants.map((v) => v.price));
      }
      if (precioEvaluado > maxPrice) return false;
      return true;
    });

    if (sort === "low") {
      result.sort(
        (a, b) =>
          resolverVarianteMostrada(a, formato, selectedSize).price -
          resolverVarianteMostrada(b, formato, selectedSize).price,
      );
    } else if (sort === "high") {
      result.sort(
        (a, b) =>
          resolverVarianteMostrada(b, formato, selectedSize).price -
          resolverVarianteMostrada(a, formato, selectedSize).price,
      );
    } else if (sort === "recent") {
      result.sort((a, b) => Number(b.recent) - Number(a.recent));
    }

    return result;
  }, [initialProducts, search, gender, brand, tipo, formato, selectedSize, maxPrice, sort]);

  // 7. Cálculo de paginación (9 productos por página)
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endIndex = Math.min(currentPage * ITEMS_PER_PAGE, filtered.length);

  const cambiarPagina = (nuevaPagina: number) => {
    if (nuevaPagina < 1 || nuevaPagina > totalPages || nuevaPagina === currentPage) return;
    setCurrentPage(nuevaPagina);
    if (typeof window !== "undefined") {
      const targetElement = document.querySelector(".catalog-toolbar") || document.querySelector(".catalog-layout");
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  // 8. Reseteo y control de filtros
  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setGender("");
    setBrand("");
    setTipo("");
    setFormato("");
    setSelectedSize("");
    setMaxPrice(globalMaxPrice);
    setCurrentPage(1);
  };

  // Comprobar si existen filtros activos para mostrar la barra de chips
  const hasActiveFilters = Boolean(
    search ||
    gender ||
    brand ||
    tipo ||
    formato ||
    selectedSize ||
    maxPrice < globalMaxPrice,
  );

  const pageTitle = useMemo(() => {
    if (formato === "decant") {
      if (gender) return `Decants para ${gender.toLowerCase()}`;
      if (tipo === "nicho") return "Decants de Perfumes Nicho";
      if (tipo === "arabe") return "Decants de Perfumería Árabe";
      if (tipo === "disenador") return "Decants de Diseñador";
      return "Decants y muestras de viaje";
    }

    if (formato === "tester") {
      if (gender) return `Testers para ${gender.toLowerCase()}`;
      if (tipo === "nicho") return "Testers de Perfumes Nicho";
      if (tipo === "arabe") return "Testers de Perfumería Árabe";
      if (tipo === "disenador") return "Testers de Diseñador";
      return "Colección Testers";
    }

    if (tipo === "disenador") {
      if (gender) return `Perfumes de Diseñador para ${gender.toLowerCase()}`;
      return "Perfumes de Diseñador";
    }

    if (tipo === "arabe") {
      if (gender) return `Perfumes Árabes para ${gender.toLowerCase()}`;
      return "Alta Perfumería Árabe";
    }

    if (tipo === "nicho") {
      if (gender) return `Perfumes Nicho para ${gender.toLowerCase()}`;
      return "Perfumes de Autor y Nicho";
    }

    if (gender) {
      return gender.toLowerCase() === "unisex"
        ? "Perfumes Unisex"
        : `Perfumes para ${gender.toLowerCase()}`;
    }

    return "Todos los perfumes";
  }, [gender, tipo, formato]);

  return (
    <main className="catalog-page">
      <div className="catalog-intro">
        <p className="eyebrow">Colección Maison</p>
        <h1>{pageTitle}</h1>
        <p>
          Explora nuestra selección de fragancias originales y encuentra el
          aroma que se convertirá en tu sello personal.
        </p>
      </div>

      <div className="catalog-toolbar">
        <div className="catalog-search">
          <Icon name="search" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar por perfume o marca"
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
            ariaLabel="Ordenar perfumes"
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
        {/* Barra lateral de filtros */}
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

          {/* Filtro Género */}
          <div className="filter-group">
            <label htmlFor="filter-gender">Género</label>
            <FilterSelect
              id="filter-gender"
              value={gender}
              options={GENDER_OPTIONS}
              onChange={(val) => {
                setGender(val);
                setCurrentPage(1);
              }}
            />
          </div>

          {/* Filtro Línea / Gama Comercial */}
          <div className="filter-group">
            <label htmlFor="filter-linea">Línea / Gama</label>
            <FilterSelect
              id="filter-linea"
              value={tipo}
              options={LINEA_OPTIONS}
              onChange={(val) => {
                setTipo(val);
                setCurrentPage(1);
              }}
            />
          </div>

          {/* Filtro Formato de compra */}
          <div className="filter-group">
            <label htmlFor="filter-formato">Formato de compra</label>
            <FilterSelect
              id="filter-formato"
              value={formato}
              options={FORMATO_OPTIONS}
              onChange={(val) => {
                setFormato(val);
                setCurrentPage(1);
              }}
            />
          </div>

          {/* Filtro Marca */}
          <div className="filter-group">
            <label htmlFor="filter-brand">Marca</label>
            <FilterSelect
              id="filter-brand"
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

          {/* Filtro Precio Máximo Dinámico */}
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

          {/* Filtro Presentación / Mililitros organizado en Frascos y Decants */}
          <div className="filter-group">
            <div className="filter-group-head">
              <span>Presentación</span>
              <button
                type="button"
                className={`size-pill size-pill-all ${selectedSize === "" ? "active" : ""}`}
                onClick={() => {
                  setSelectedSize("");
                  setCurrentPage(1);
                }}
              >
                Todas
              </button>
            </div>

            {frascoSizes.length > 0 && (
              <div className="size-subgroup">
                <span className="size-sublabel">Frascos completos</span>
                <div className="size-pills-grid">
                  {frascoSizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`size-pill ${selectedSize === s ? "active" : ""}`}
                      onClick={() => {
                        const next = selectedSize === s ? "" : s;
                        setSelectedSize(next);
                        if (next && formato === "decant") setFormato("");
                        setCurrentPage(1);
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {decantSizes.length > 0 && (
              <>
                {frascoSizes.length > 0 && <div className="size-divider" />}
                <div className="size-subgroup">
                  <span className="size-sublabel size-sublabel--decant">
                    <Icon name="decant" size={11} /> Decants
                  </span>
                  <div className="size-pills-grid">
                    {decantSizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className={`size-pill ${selectedSize === s ? "active" : ""}`}
                        onClick={() => {
                          const next = selectedSize === s ? "" : s;
                          setSelectedSize(next);
                          if (next && formato === "frasco") setFormato("");
                          setCurrentPage(1);
                        }}
                      >
                        {s.replace(/\(decant\)/i, "").trim()}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            onClick={() => setFiltersOpen(false)}
            className="btn btn-gold filter-apply full"
            type="button"
          >
            Ver {filtered.length} resultados
          </button>
        </aside>

        {filtersOpen && (
          <button
            className="filter-scrim"
            onClick={() => setFiltersOpen(false)}
            aria-label="Cerrar filtros"
            type="button"
          />
        )}

        {/* Zona de resultados */}
        <div className="catalog-results">
          {/* Barra de Chips de filtros activos */}
          {hasActiveFilters && (
            <div className="active-filters">
              <span className="active-filters-label">Filtros:</span>

              {gender && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => {
                    setGender("");
                    setCurrentPage(1);
                  }}
                >
                  {gender} <span className="remove-x">✕</span>
                </button>
              )}

              {tipo && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => {
                    setTipo("");
                    setCurrentPage(1);
                  }}
                >
                  Línea: {tipo === "disenador" ? "Diseñador" : tipo === "arabe" ? "Árabe" : "Nicho"} <span className="remove-x">✕</span>
                </button>
              )}

              {formato && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => {
                    setFormato("");
                    setCurrentPage(1);
                  }}
                >
                  Formato:{" "}
                  {({
                    decant: "Decants de viaje",
                    tester: "Testers",
                    frasco: "Frascos completos",
                  } as Record<string, string>)[formato] || formato}{" "}
                  <span className="remove-x">✕</span>
                </button>
              )}

              {brand && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => {
                    setBrand("");
                    setCurrentPage(1);
                  }}
                >
                  {brand} <span className="remove-x">✕</span>
                </button>
              )}

              {selectedSize && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => {
                    setSelectedSize("");
                    setCurrentPage(1);
                  }}
                >
                  {selectedSize} <span className="remove-x">✕</span>
                </button>
              )}

              {maxPrice < globalMaxPrice && (
                <button
                  type="button"
                  className="filter-chip"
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
                  className="filter-chip"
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

          {/* Contador de resultados */}
          <div className="result-count">
            {filtered.length > 0 ? (
              <>
                Mostrando <strong>{startIndex}–{endIndex}</strong> de{" "}
                <strong>{filtered.length}</strong> fragancias
                {totalPages > 1 && (
                  <span className="result-page-tag"> · Página {currentPage} de {totalPages}</span>
                )}
              </>
            ) : (
              "0 productos encontrados"
            )}
          </div>

          {paginatedProducts.length > 0 ? (
            <>
              {/* Grilla de productos (9 por página) */}
              <div className="product-grid catalog">
                {paginatedProducts.map((product) => {
                  const defaultVariant = resolverVarianteMostrada(product, formato, selectedSize);
                  const price = defaultVariant.price;
                  const oldPrice = getVariantOldPrice(product, defaultVariant);
                  const discount = formatDiscount(price, oldPrice);
                  const productUrl =
                    selectedSize || formato === "decant" || oldPrice
                      ? `/perfumes/${product.slug}?presentacion=${encodeURIComponent(defaultVariant.size)}`
                      : `/perfumes/${product.slug}`;

                  return (
                    <article className="product-card" key={product.id}>
                      <div className="product-photo">
                        {discount && (
                          <span className="sale-badge">{discount}</span>
                        )}
                        {product.recent && (
                          <span className="new-badge">Nuevo</span>
                        )}
                        {(product.isTester || product.name.toLowerCase().includes("tester")) && (
                          <span className="tester-badge">Tester</span>
                        )}
                        <a
                          href={productUrl}
                          aria-label={`Ver detalles de ${product.brand} ${product.name}`}
                        >
                          <img
                            src={product.image}
                            alt={`${product.brand} ${product.name}`}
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
                            // Pasamos el nombre real para el Toast
                            addToCart(
                              product.id,
                              defaultVariant.size,
                              1,
                              product.name,
                            );
                          }}
                          type="button"
                          aria-label={`Añadir ${product.name} al carrito`}
                        >
                          <Icon name="bag" size={17} /> Añadir al carrito
                        </button>
                      </div>

                      <div className="product-copy">
                        <p className="brand">{product.brand}</p>
                        <h3>
                          <a href={productUrl}>{product.name}</a>
                        </h3>
                        <p className="meta">
                          {product.gender}
                          {product.concentration ? ` · ${product.concentration}` : ""}
                          {` · ${defaultVariant.size}`}
                        </p>
                        <div className="price-row">
                          <strong>{formatPrice(price)}</strong>
                          {oldPrice && <s>{formatPrice(oldPrice)}</s>}
                        </div>
                        <a className="detail-link" href={productUrl}>
                          Ver detalles <Icon name="arrow" size={16} />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Controles de Paginación */}
              {totalPages > 1 && (
                <nav
                  className="pagination-container"
                  aria-label="Navegación de páginas del catálogo"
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
                          <span key={item} className="pagination-ellipsis" aria-hidden="true">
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
          ) : initialProducts.length === 0 ? (
            <div className="empty-state">
              <Icon name="sparkles" size={38} />
              <h3>Colección en Curaduría</h3>
              <p>Nuestra selección de fragancias se encuentra en proceso de curaduría oficial. Muy pronto nuevas piezas disponibles.</p>
            </div>
          ) : (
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
          )}
        </div>
      </div>
    </main>
  );
}
