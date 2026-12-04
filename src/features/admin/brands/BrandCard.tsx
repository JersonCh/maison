import type { MarcaAdminItem } from "@/types/database";
import Icon from "@/components/ui/Icon";
import { getBadgeLinea } from "./types";

interface BrandCardProps {
  marca: MarcaAdminItem;
  onAlternarEstado: (m: MarcaAdminItem) => void;
  onEditar: (m: MarcaAdminItem) => void;
  onSolicitarEliminar: (m: MarcaAdminItem) => void;
}

function formatearConteoMarca(
  totalPerfumes: number,
  totalCosmeticos: number,
  enPerfumes: boolean,
): string {
  const etiquetaPerfume = totalPerfumes === 1 ? "fragancia" : "fragancias";
  const etiquetaCosmetico = totalCosmeticos === 1 ? "cosmético" : "cosméticos";

  if (totalPerfumes > 0 && totalCosmeticos > 0) {
    return `${totalPerfumes} ${etiquetaPerfume} · ${totalCosmeticos} ${etiquetaCosmetico}`;
  }
  if (totalCosmeticos > 0 && !enPerfumes) {
    return `${totalCosmeticos} ${etiquetaCosmetico} en catálogo`;
  }
  if (totalCosmeticos > 0) {
    return `${totalCosmeticos} ${etiquetaCosmetico} · 0 fragancias`;
  }
  if (totalPerfumes > 0) {
    return `${totalPerfumes} ${etiquetaPerfume} en catálogo`;
  }
  if (!enPerfumes) {
    return "0 cosméticos registrados";
  }
  return "0 fragancias registradas en catálogo";
}

export default function BrandCard({
  marca,
  onAlternarEstado,
  onEditar,
  onSolicitarEliminar,
}: Readonly<BrandCardProps>) {
  const enPerfumes = marca.en_perfumes !== false;
  const badge = getBadgeLinea(marca.tipo_comercial, enPerfumes);
  const iniciales = marca.nombre.slice(0, 2).toUpperCase();
  const totalPerfumes = Number(marca.total_productos ?? 0);
  const totalCosmeticos = Number(marca.total_cosmeticos ?? 0);
  const tieneVinculos = totalPerfumes + totalCosmeticos > 0;
  const resumenVinculos = formatearConteoMarca(
    totalPerfumes,
    totalCosmeticos,
    enPerfumes,
  );

  return (
    <article className="brand-card">
      <div>
        {/* Encabezado de la tarjeta: Monograma, Nombre y Badge */}
        <div className="brand-card-head">
          <div className="brand-card-identity">
            <div className="brand-card-monogram">{iniciales}</div>

            <div>
              <strong className="brand-card-name">{marca.nombre}</strong>
              <span className="brand-card-slug">slug: {marca.slug}</span>
            </div>
          </div>

          <span className={`brand-badge ${badge.className}`}>
            {badge.label}
          </span>
        </div>

        {/* País de procedencia (solo si aplica a perfumería y tiene valor asignado) */}
        {enPerfumes && marca.pais_origen?.trim() ? (
          <p className="brand-card-origin">Origen: {marca.pais_origen}</p>
        ) : null}

        {/* Contador de productos vinculados */}
        <div
          className={`brand-card-count${tieneVinculos ? " has-products" : ""}`}
        >
          <span className="brand-card-count-dot" />
          <span>{resumenVinculos}</span>
        </div>
      </div>

      {/* Pie de acciones de la tarjeta */}
      <div className="brand-card-footer">
        <button
          type="button"
          onClick={() => onAlternarEstado(marca)}
          className={`brand-status-btn${marca.activo ? " is-active" : ""}`}
          title={
            marca.activo
              ? "Pausar marca en la tienda"
              : "Activar marca en la tienda"
          }
        >
          <span className="brand-status-dot" />
          {marca.activo ? "Activa" : "Pausada"}
        </button>

        <div className="brand-card-actions">
          <button
            type="button"
            onClick={() => onEditar(marca)}
            className="brand-action-edit"
            title="Editar marca"
          >
            <Icon name="edit" size={13} />
            <span>Editar</span>
          </button>

          <button
            type="button"
            onClick={() => onSolicitarEliminar(marca)}
            className="brand-action-delete"
            title="Eliminar o reasignar marca"
            aria-label={`Retirar marca ${marca.nombre}`}
          >
            <Icon name="trash" size={13} />
          </button>
        </div>
      </div>
    </article>
  );
}
