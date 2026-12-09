import { useState, useMemo, useEffect } from "react";
import {
  COSMETIC_CATEGORIES,
  obtenerEtiquetaCosmeticoTexto,
  type CosmeticAdminItem,
} from "@/types/cosmetic";
import { formatPrice } from "@/lib/formatters";
import Icon from "@/components/ui/Icon";
import AdminPagination from "@/components/admin/AdminPagination";
import AdminToolbar, { type AdminToolbarFilter } from "@/components/admin/AdminToolbar";
import type { FilterSelectOption } from "@/components/ui/FilterSelect";

interface Props {
  cosmetics: CosmeticAdminItem[];
  onEdit: (cosmetic: CosmeticAdminItem) => void;
  onToggleActive: (id: number, currentActive: boolean) => Promise<void>;
  onDelete: (id: number, name: string) => Promise<void> | void;
  onAddNew: () => void;
}

const ITEMS_PER_PAGE = 8;

const TIPO_OPTIONS: FilterSelectOption[] = [
  { value: "", label: "Todos los tipos" },
  ...COSMETIC_CATEGORIES.map((cat) => ({ value: cat, label: cat })),
];

const ESTADO_OPTIONS: FilterSelectOption[] = [
  { value: "", label: "Todos los estados" },
  { value: "activos", label: "Activos" },
  { value: "borradores", label: "Borradores" },
];

function esFotoPendienteCosmetico(c: CosmeticAdminItem): boolean {
  return (
    c.imagenes.length === 0 ||
    (c.imagenes.length === 1 &&
      (c.imagenes[0].includes("logo-no-fondo300") ||
        c.imagenes[0].includes("imagenxdefecto") ||
        c.imagenes[0].trim() === ""))
  );
}

function formatearConteoFotos(total: number): string {
  return total === 1 ? "1 foto" : `${total} fotos`;
}

function cumpleFiltrosCosmetico(
  c: CosmeticAdminItem,
  filtros: {
    query: string;
    categoria: string;
    marca: string;
    estado: string;
    fotos: string;
  },
): boolean {
  const { query, categoria, marca, estado, fotos } = filtros;
  if (
    query &&
    !`${c.marca} ${c.nombre} ${c.categoria} ${c.descripcion}`
      .toLowerCase()
      .includes(query)
  ) {
    return false;
  }
  if (categoria && c.categoria !== categoria) return false;
  if (marca && c.marca !== marca) return false;
  if (estado === "activos" && !c.activo) return false;
  if (estado === "borradores" && c.activo) return false;

  const sinFoto = esFotoPendienteCosmetico(c);
  if (fotos === "pendientes" && !sinFoto) return false;
  if (fotos === "con_foto" && sinFoto) return false;
  return true;
}

function CosmeticTableRow({
  cosmetic: c,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  cosmetic: CosmeticAdminItem;
  onEdit: (cosmetic: CosmeticAdminItem) => void;
  onToggleActive: (id: number, currentActive: boolean) => Promise<void>;
  onDelete: (id: number, name: string) => Promise<void> | void;
}>) {
  const badgeLabel = obtenerEtiquetaCosmeticoTexto(c.etiqueta_destacada);
  const tienePrecioRef = Boolean(
    c.precio_referencia && c.precio_referencia > c.precio,
  );
  const sinFoto = esFotoPendienteCosmetico(c);

  return (
    <div
      className="table-row"
      style={{ gridTemplateColumns: "2.3fr 1fr 1fr .7fr .7fr .8fr" }}
    >
      <span className="table-product">
        <img
          src={c.imagenes[0] || "/assets/imagenxdefecto.svg"}
          alt={c.nombre}
          onError={(e) => {
            (e.target as HTMLImageElement).src = "/assets/imagenxdefecto.svg";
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
        {tienePrecioRef && c.precio_referencia && (
          <del style={{ color: "#999", marginLeft: "6px", fontSize: "12px" }}>
            {formatPrice(c.precio_referencia)}
          </del>
        )}
      </span>

      <span
        style={{
          fontSize: "12.5px",
          color: "var(--gold-deep)",
          fontWeight: 500,
        }}
      >
        {sinFoto ? (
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
          formatearConteoFotos(c.imagenes.length)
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
}

export default function CosmeticsTable({
  cosmetics,
  onEdit,
  onToggleActive,
  onDelete,
  onAddNew,
}: Readonly<Props>) {
  const [busqueda, setBusqueda] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState<string>("");
  const [filtroMarca, setFiltroMarca] = useState<string>("");
  const [filtroEstado, setFiltroEstado] = useState<string>("");
  const [filtroFotos, setFiltroFotos] = useState<string>("");
  const [paginaActual, setPaginaActual] = useState(1);

  const marcasDisponibles = useMemo(() => {
    return Array.from(
      new Set(cosmetics.map((c) => c.marca.trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b));
  }, [cosmetics]);

  const brandOptions = useMemo<FilterSelectOption[]>(
    () => [
      { value: "", label: "Todas las marcas" },
      ...marcasDisponibles.map((m) => ({ value: m, label: m })),
    ],
    [marcasDisponibles],
  );

  const totalPendientesFoto = useMemo(
    () => cosmetics.filter(esFotoPendienteCosmetico).length,
    [cosmetics],
  );

  const fotosOptions = useMemo<FilterSelectOption[]>(() => {
    const etiquetaPendientes =
      totalPendientesFoto > 0
        ? `Pendientes de foto (${totalPendientesFoto})`
        : "Pendientes de foto";
    return [
      { value: "", label: "Fotos: Todas" },
      { value: "con_foto", label: "Con fotografías" },
      { value: "pendientes", label: etiquetaPendientes },
    ];
  }, [totalPendientesFoto]);

  const hayFiltrosActivos = useMemo(() => {
    return (
      Boolean(busqueda.trim()) ||
      Boolean(filtroCategoria) ||
      Boolean(filtroMarca) ||
      Boolean(filtroEstado) ||
      Boolean(filtroFotos)
    );
  }, [busqueda, filtroCategoria, filtroMarca, filtroEstado, filtroFotos]);

  const limpiarFiltros = () => {
    setBusqueda("");
    setFiltroCategoria("");
    setFiltroMarca("");
    setFiltroEstado("");
    setFiltroFotos("");
    setPaginaActual(1);
  };

  const cosmeticosFiltrados = useMemo(() => {
    const query = busqueda.toLowerCase().trim();
    return cosmetics.filter((c) =>
      cumpleFiltrosCosmetico(c, {
        query,
        categoria: filtroCategoria,
        marca: filtroMarca,
        estado: filtroEstado,
        fotos: filtroFotos,
      }),
    );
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

  const toolbarFilters = useMemo<AdminToolbarFilter[]>(
    () => [
      {
        id: "tipo",
        ariaLabel: "Filtrar por tipo de producto",
        value: filtroCategoria,
        options: TIPO_OPTIONS,
        onChange: (val) => {
          setFiltroCategoria(val);
          setPaginaActual(1);
        },
      },
      {
        id: "marca",
        ariaLabel: "Filtrar por marca",
        value: filtroMarca,
        options: brandOptions,
        searchable: true,
        searchPlaceholder: "Buscar marca...",
        onChange: (val) => {
          setFiltroMarca(val);
          setPaginaActual(1);
        },
      },
      {
        id: "estado",
        ariaLabel: "Filtrar por estado",
        value: filtroEstado,
        options: ESTADO_OPTIONS,
        onChange: (val) => {
          setFiltroEstado(val);
          setPaginaActual(1);
        },
      },
      {
        id: "fotos",
        ariaLabel: "Filtrar por estado de fotografías",
        value: filtroFotos,
        options: fotosOptions,
        onChange: (val) => {
          setFiltroFotos(val);
          setPaginaActual(1);
        },
      },
    ],
    [filtroCategoria, filtroMarca, brandOptions, filtroEstado, filtroFotos, fotosOptions],
  );

  return (
    <div className="products-admin">
      <AdminToolbar
        searchValue={busqueda}
        searchPlaceholder="Buscar cosmético o marca..."
        onSearchChange={(val) => {
          setBusqueda(val);
          setPaginaActual(1);
        }}
        filters={toolbarFilters}
        showReset={hayFiltrosActivos}
        onReset={limpiarFiltros}
        actions={
          <button type="button" className="btn btn-gold" onClick={onAddNew}>
            <Icon name="plus" /> Nuevo cosmético
          </button>
        }
      />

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
          cosmeticosPaginados.map((c) => (
            <CosmeticTableRow
              key={c.id}
              cosmetic={c}
              onEdit={onEdit}
              onToggleActive={onToggleActive}
              onDelete={onDelete}
            />
          ))
        )}

        <AdminPagination
          totalItems={cosmeticosFiltrados.length}
          startIndex={inicio}
          endIndex={fin}
          currentPage={paginaActual}
          totalPages={totalPaginas}
          itemLabel="cosméticos"
          onPageChange={cambiarPagina}
        />
      </div>
    </div>
  );
}
