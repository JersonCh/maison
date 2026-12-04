import { useState, useMemo, useEffect } from "react";
import {
  COSMETIC_CATEGORIES,
  obtenerEtiquetaCosmeticoTexto,
  type CosmeticAdminItem,
} from "@/types/cosmetic";
import { generarPaginasVisibles } from "@/lib/pagination";
import { formatPrice } from "@/lib/formatters";
import Icon from "@/components/ui/Icon";

interface Props {
  cosmetics: CosmeticAdminItem[];
  onEdit: (cosmetic: CosmeticAdminItem) => void;
  onToggleActive: (id: number, currentActive: boolean) => Promise<void>;
  onDelete: (id: number, name: string) => Promise<void> | void;
  onAddNew: () => void;
}

const ITEMS_PER_PAGE = 8;

function esFotoPendienteCosmetico(c: CosmeticAdminItem): boolean {
  return (
    c.imagenes.length === 0 ||
    (c.imagenes.length === 1 &&
      (c.imagenes[0].includes("logo-no-fondo300") ||
        c.imagenes[0].includes("imagenxdefecto") ||
        c.imagenes[0].trim() === ""))
  );
}

export default function CosmeticsTable({
  cosmetics,
  onEdit,
  onToggleActive,
  onDelete,
  onAddNew,
}: Props) {
  const [busqueda, setBusqueda] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState<string>("todos");
  const [filtroMarca, setFiltroMarca] = useState<string>("todos");
  const [filtroEstado, setFiltroEstado] = useState<string>("todos");
  const [filtroFotos, setFiltroFotos] = useState<string>("todos");
  const [paginaActual, setPaginaActual] = useState(1);

  const marcasDisponibles = useMemo(() => {
    return Array.from(
      new Set(cosmetics.map((c) => c.marca.trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b));
  }, [cosmetics]);

  const totalPendientesFoto = useMemo(
    () => cosmetics.filter(esFotoPendienteCosmetico).length,
    [cosmetics],
  );

  const hayFiltrosActivos = useMemo(() => {
    return (
      Boolean(busqueda.trim()) ||
      filtroCategoria !== "todos" ||
      filtroMarca !== "todos" ||
      filtroEstado !== "todos" ||
      filtroFotos !== "todos"
    );
  }, [busqueda, filtroCategoria, filtroMarca, filtroEstado, filtroFotos]);

  const limpiarFiltros = () => {
    setBusqueda("");
    setFiltroCategoria("todos");
    setFiltroMarca("todos");
    setFiltroEstado("todos");
    setFiltroFotos("todos");
    setPaginaActual(1);
  };

  const cosmeticosFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return cosmetics.filter((c) => {
      const coincideTexto =
        !q ||
        `${c.marca} ${c.nombre} ${c.categoria} ${c.descripcion}`
          .toLowerCase()
          .includes(q);

      const coincideCategoria =
        filtroCategoria === "todos" || c.categoria === filtroCategoria;

      const coincideMarca =
        filtroMarca === "todos" || c.marca === filtroMarca;

      let coincideEstado = true;
      if (filtroEstado === "activos") coincideEstado = c.activo;
      if (filtroEstado === "borradores") coincideEstado = !c.activo;

      let coincideFotos = true;
      if (filtroFotos === "pendientes") {
        coincideFotos = esFotoPendienteCosmetico(c);
      } else if (filtroFotos === "con_foto") {
        coincideFotos = !esFotoPendienteCosmetico(c);
      }

      return (
        coincideTexto &&
        coincideCategoria &&
        coincideMarca &&
        coincideEstado &&
        coincideFotos
      );
    });
  }, [cosmetics, busqueda, filtroCategoria, filtroMarca, filtroEstado, filtroFotos]);

  const totalPaginas = Math.max(
    1,
    Math.ceil(cosmeticosFiltrados.length / ITEMS_PER_PAGE),
  );

  useEffect(() => {
    if (paginaActual > totalPaginas) {
      setPaginaActual(1);
    }
  }, [totalPaginas, paginaActual]);

  const inicio = (paginaActual - 1) * ITEMS_PER_PAGE + 1;
  const fin = Math.min(paginaActual * ITEMS_PER_PAGE, cosmeticosFiltrados.length);

  const cosmeticosPaginados = useMemo(() => {
    const start = (paginaActual - 1) * ITEMS_PER_PAGE;
    return cosmeticosFiltrados.slice(start, start + ITEMS_PER_PAGE);
  }, [cosmeticosFiltrados, paginaActual]);

  const cambiarPagina = (nuevaPagina: number) => {
    if (
      nuevaPagina < 1 ||
      nuevaPagina > totalPaginas ||
      nuevaPagina === paginaActual
    ) {
      return;
    }
    setPaginaActual(nuevaPagina);
    if (typeof window !== "undefined") {
      document.querySelector(".admin-tools")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  const renderEmptyAction = () => {
    if (cosmetics.length === 0) {
      return (
        <button type="button" className="btn btn-gold" onClick={onAddNew}>
          <Icon name="plus" /> Agregar primer cosmético
        </button>
      );
    }
    if (!hayFiltrosActivos) return null;
    return (
      <button
        type="button"
        className="btn btn-outline"
        style={{
          fontSize: "12px",
          padding: "6px 14px",
          borderColor: "var(--gold)",
          color: "var(--gold-deep)",
        }}
        onClick={limpiarFiltros}
      >
        Restablecer filtros
      </button>
    );
  };

  return (
    <div className="products-admin">
      <div
        className="admin-tools"
        style={{ gap: "14px", alignItems: "center", flexWrap: "wrap" }}
      >
        <div
          style={{
            display: "flex",
            gap: "8px",
            alignItems: "center",
            flex: 1,
            flexWrap: "wrap",
            minWidth: "300px",
          }}
        >
          <div
            className="catalog-search"
            style={{ position: "relative", minWidth: "220px", flex: "1 1 220px" }}
          >
            <Icon name="search" />
            <input
              placeholder="Buscar cosmético o marca..."
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPaginaActual(1);
              }}
              style={{ paddingRight: "25px" }}
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => {
                  setBusqueda("");
                  setPaginaActual(1);
                }}
                style={{
                  position: "absolute",
                  right: "6px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  border: 0,
                  background: "none",
                  color: "var(--muted)",
                  cursor: "pointer",
                  padding: "4px",
                  display: "grid",
                  placeItems: "center",
                }}
                aria-label="Borrar búsqueda"
              >
                <Icon name="close" size={12} />
              </button>
            )}
          </div>

          <select
            value={filtroCategoria}
            onChange={(e) => {
              setFiltroCategoria(e.target.value);
              setPaginaActual(1);
            }}
            style={{
              padding: "10px 12px",
              fontSize: "12.5px",
              border:
                filtroCategoria !== "todos"
                  ? "1px solid var(--gold)"
                  : "1px solid #dcdad3",
              background:
                filtroCategoria !== "todos" ? "rgba(215, 173, 87, 0.08)" : "#fff",
              cursor: "pointer",
              borderRadius: "4px",
              fontWeight: filtroCategoria !== "todos" ? 600 : "normal",
            }}
          >
            <option value="todos">Todos los tipos</option>
            {COSMETIC_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={filtroMarca}
            onChange={(e) => {
              setFiltroMarca(e.target.value);
              setPaginaActual(1);
            }}
            style={{
              padding: "10px 12px",
              fontSize: "12.5px",
              border:
                filtroMarca !== "todos"
                  ? "1px solid var(--gold)"
                  : "1px solid #dcdad3",
              background:
                filtroMarca !== "todos" ? "rgba(215, 173, 87, 0.08)" : "#fff",
              cursor: "pointer",
              borderRadius: "4px",
              fontWeight: filtroMarca !== "todos" ? 600 : "normal",
            }}
          >
            <option value="todos">Todas las marcas</option>
            {marcasDisponibles.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={filtroEstado}
            onChange={(e) => {
              setFiltroEstado(e.target.value);
              setPaginaActual(1);
            }}
            style={{
              padding: "10px 12px",
              fontSize: "12.5px",
              border:
                filtroEstado !== "todos"
                  ? "1px solid var(--gold)"
                  : "1px solid #dcdad3",
              background:
                filtroEstado !== "todos" ? "rgba(215, 173, 87, 0.08)" : "#fff",
              cursor: "pointer",
              borderRadius: "4px",
              fontWeight: filtroEstado !== "todos" ? 600 : "normal",
            }}
          >
            <option value="todos">Todos los estados</option>
            <option value="activos">Activos</option>
            <option value="borradores">Borradores</option>
          </select>

          <select
            value={filtroFotos}
            onChange={(e) => {
              setFiltroFotos(e.target.value);
              setPaginaActual(1);
            }}
            style={{
              padding: "10px 12px",
              fontSize: "12.5px",
              border:
                filtroFotos !== "todos"
                  ? "1px solid var(--gold)"
                  : "1px solid #dcdad3",
              background:
                filtroFotos !== "todos" ? "rgba(215, 173, 87, 0.08)" : "#fff",
              cursor: "pointer",
              borderRadius: "4px",
              fontWeight: filtroFotos !== "todos" ? 600 : "normal",
            }}
          >
            <option value="todos">Fotos: Todas</option>
            <option value="con_foto">Con fotografías</option>
            <option value="pendientes">
              Pendientes de foto {totalPendientesFoto > 0 ? `(${totalPendientesFoto})` : ""}
            </option>
          </select>

          {hayFiltrosActivos && (
            <button
              type="button"
              onClick={limpiarFiltros}
              style={{
                background: "none",
                border: "1px dashed #c0bcaf",
                padding: "8px 12px",
                borderRadius: "4px",
                fontSize: "12px",
                color: "var(--muted)",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <Icon name="close" size={10} />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>

        <button type="button" className="btn btn-gold" onClick={onAddNew}>
          <Icon name="plus" /> Nuevo Cosmético
        </button>
      </div>

      <div className="admin-table">
        <div
          className="table-row table-head"
          style={{ gridTemplateColumns: "2.3fr 1fr 1fr .7fr .7fr .8fr" }}
        >
          <span>Cosmético</span>
          <span>Tipo de producto</span>
          <span>Precio (S/)</span>
          <span>Fotos</span>
          <span>Estado</span>
          <span>Acciones</span>
        </div>

        {cosmeticosFiltrados.length === 0 ? (
          <div
            style={{
              padding: "45px 20px",
              textAlign: "center",
              color: "var(--muted)",
              fontSize: "14px",
            }}
          >
            <p style={{ margin: "0 0 12px", color: "var(--charcoal)" }}>
              {cosmetics.length === 0
                ? "Aún no has registrado cosméticos en esta colección."
                : "No se encontraron cosméticos que coincidan con los filtros."}
            </p>
            {renderEmptyAction()}
          </div>
        ) : (
          cosmeticosPaginados.map((c) => {
            const badgeLabel = obtenerEtiquetaCosmeticoTexto(c.etiqueta_destacada);
            return (
              <div
                className="table-row"
                key={c.id}
                style={{ gridTemplateColumns: "2.3fr 1fr 1fr .7fr .7fr .8fr" }}
              >
                <span className="table-product">
                  <img
                    src={c.imagenes[0] || "/assets/imagenxdefecto.svg"}
                    alt={c.nombre}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        "/assets/imagenxdefecto.svg";
                    }}
                  />
                  <b>
                    {c.nombre}
                    <small>{c.marca}</small>
                    {badgeLabel && (
                      <div style={{ marginTop: "4px" }}>
                        <span
                          style={{
                            fontSize: "9.5px",
                            letterSpacing: "0.05em",
                            padding: "1px 6px",
                            borderRadius: "3px",
                            textTransform: "uppercase",
                            fontWeight: 600,
                            background: "rgba(215, 173, 87, 0.16)",
                            color: "#9a7828",
                          }}
                        >
                          {badgeLabel}
                        </span>
                      </div>
                    )}
                  </b>
                </span>

                <span>{c.categoria}</span>

                <span style={{ fontSize: "13px" }}>
                  <strong>{formatPrice(c.precio)}</strong>
                  {c.precio_referencia && c.precio_referencia > c.precio ? (
                    <del style={{ color: "#999", marginLeft: "6px", fontSize: "12px" }}>
                      {formatPrice(c.precio_referencia)}
                    </del>
                  ) : null}
                </span>

                <span
                  style={{
                    fontSize: "12.5px",
                    color: "var(--gold-deep)",
                    fontWeight: 500,
                  }}
                >
                  {esFotoPendienteCosmetico(c) ? (
                    <span
                      style={{
                        fontSize: "10.5px",
                        color: "var(--gold-deep)",
                        background: "rgba(240, 212, 126, 0.15)",
                        border: "1px solid rgba(150, 108, 40, 0.3)",
                        padding: "2px 7px",
                        borderRadius: "3px",
                        fontWeight: 600,
                      }}
                    >
                      Foto pendiente
                    </span>
                  ) : (
                    `${c.imagenes.length} ${c.imagenes.length === 1 ? "foto" : "fotos"}`
                  )}
                </span>

                <span>
                  <i className={c.activo ? "status-on" : "status-off"}>
                    {c.activo ? "Activo" : "Borrador"}
                  </i>
                </span>

                <span className="table-actions">
                  <button
                    onClick={() => onEdit(c)}
                    aria-label="Editar cosmético"
                    title="Editar cosmético"
                    type="button"
                  >
                    <Icon name="edit" />
                  </button>

                  <button
                    onClick={() => onToggleActive(c.id, c.activo)}
                    aria-label="Alternar visibilidad en tienda"
                    title={c.activo ? "Desactivar" : "Activar"}
                    type="button"
                  >
                    <Icon name="eye" />
                  </button>

                  <button
                    onClick={() => onDelete(c.id, c.nombre)}
                    aria-label="Eliminar cosmético"
                    title="Eliminar cosmético"
                    type="button"
                  >
                    <Icon name="trash" />
                  </button>
                </span>
              </div>
            );
          })
        )}

        {cosmeticosFiltrados.length > 0 && (
          <div className="admin-pagination">
            <div className="admin-pagination-info">
              Mostrando <strong>{inicio}–{fin}</strong> de{" "}
              <strong>{cosmeticosFiltrados.length}</strong> cosméticos
              {totalPaginas > 1 && ` · Página ${paginaActual} de ${totalPaginas}`}
            </div>

            {totalPaginas > 1 && (
              <div className="admin-pagination-controls">
                <button
                  type="button"
                  className="admin-page-btn"
                  disabled={paginaActual <= 1}
                  onClick={() => cambiarPagina(paginaActual - 1)}
                  aria-label="Página anterior"
                >
                  ← Anterior
                </button>

                {generarPaginasVisibles(paginaActual, totalPaginas).map((item) =>
                  typeof item === "number" ? (
                    <button
                      key={item}
                      type="button"
                      className={`admin-page-num ${paginaActual === item ? "active" : ""}`}
                      onClick={() => cambiarPagina(item)}
                      aria-label={`Página ${item}`}
                      aria-current={paginaActual === item ? "page" : undefined}
                    >
                      {item}
                    </button>
                  ) : (
                    <span
                      key={item}
                      className="admin-page-ellipsis"
                      aria-hidden="true"
                    >
                      …
                    </span>
                  ),
                )}

                <button
                  type="button"
                  className="admin-page-btn"
                  disabled={paginaActual >= totalPaginas}
                  onClick={() => cambiarPagina(paginaActual + 1)}
                  aria-label="Página siguiente"
                >
                  Siguiente →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
