import { useEffect } from "react";
import type { MarcaAdminItem } from "@/types/database";
import Icon from "@/components/ui/Icon";

interface BrandDeleteModalProps {
  marcaAEliminar: MarcaAdminItem | null;
  marcas: MarcaAdminItem[];
  marcaDestinoId: number | "";
  setMarcaDestinoId: (v: number | "") => void;
  eliminando: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

function obtenerTextoBotonConfirmar(
  eliminando: boolean,
  tieneVinculos: boolean,
): string {
  if (eliminando) return "Procesando...";
  if (tieneVinculos) return "Transferir productos y retirar";
  return "Retirar marca";
}

function formatearDestinoOpcion(m: MarcaAdminItem): string {
  const perfumes = Number(m.total_productos ?? 0);
  const cosmeticos = Number(m.total_cosmeticos ?? 0);
  const scopeLabel = m.en_perfumes === false ? "Solo cosméticos" : m.tipo_comercial;
  return `${m.nombre} (${scopeLabel}) — ${perfumes} perfumes, ${cosmeticos} cosméticos`;
}

function formatearCantidad(
  total: number,
  singular: string,
  plural: string,
): string | null {
  if (total <= 0) return null;
  const etiqueta = total === 1 ? singular : plural;
  return `${total} ${etiqueta}`;
}

export default function BrandDeleteModal({
  marcaAEliminar,
  marcas,
  marcaDestinoId,
  setMarcaDestinoId,
  eliminando,
  onClose,
  onConfirm,
}: Readonly<BrandDeleteModalProps>) {
  useEffect(() => {
    if (!marcaAEliminar) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !eliminando) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [marcaAEliminar, eliminando, onClose]);

  if (!marcaAEliminar) return null;

  const totalPerfumes = Number(marcaAEliminar.total_productos ?? 0);
  const totalCosmeticos = Number(marcaAEliminar.total_cosmeticos ?? 0);
  const totalVinculados = totalPerfumes + totalCosmeticos;
  const tieneVinculos = totalVinculados > 0;
  const botonDeshabilitado = eliminando || (tieneVinculos && !marcaDestinoId);
  const textoConfirmar = obtenerTextoBotonConfirmar(eliminando, tieneVinculos);

  const resumenImpacto = [
    formatearCantidad(totalPerfumes, "perfume", "perfumes"),
    formatearCantidad(totalCosmeticos, "cosmético", "cosméticos"),
  ]
    .filter(Boolean)
    .join(" y ");

  return (
    <div className="brand-modal-overlay">
      <button
        type="button"
        aria-label="Cerrar modal de eliminación"
        disabled={eliminando}
        onClick={onClose}
        className="brand-modal-backdrop"
      />

      <div className="brand-modal-dialog brand-modal-dialog--delete">
        <div className="brand-modal-head">
          <div>
            <small className="brand-modal-eyebrow brand-modal-eyebrow--danger">
              Gestión de Catálogo
            </small>
            <h3 className="brand-modal-title">
              Retirar "{marcaAEliminar.nombre}"
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={eliminando}
            className="brand-modal-close"
            aria-label="Cerrar modal de retiro"
          >
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="brand-modal-body">
          {!tieneVinculos ? (
            <div>
              <p className="brand-delete-text">
                ¿Estás seguro de retirar{" "}
                <strong>"{marcaAEliminar.nombre}"</strong> del catálogo oficial?
              </p>
              <p className="brand-delete-muted">
                Esta marca no cuenta con productos registrados, por lo que será
                retirada de forma permanente.
              </p>
            </div>
          ) : (
            <div>
              <div className="brand-delete-warning">
                La marca <strong>"{marcaAEliminar.nombre}"</strong> tiene{" "}
                <strong>{resumenImpacto}</strong> asociados en el catálogo
                oficial.
              </div>

              <p className="brand-delete-prompt">
                Para preservar el catálogo sin dejar productos huérfanos,
                selecciona la marca destino a la que deseas transferirlos:
              </p>

              <div className="brand-delete-select-wrap">
                <select
                  id="select-marca-destino"
                  aria-label="Seleccionar marca destino"
                  value={marcaDestinoId}
                  onChange={(e) =>
                    setMarcaDestinoId(
                      e.target.value ? Number(e.target.value) : "",
                    )
                  }
                  className="brand-select"
                >
                  <option value="">Selecciona la marca destino...</option>
                  {marcas
                    .filter((m) => m.id !== marcaAEliminar.id)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {formatearDestinoOpcion(m)}
                      </option>
                    ))}
                </select>
                <small className="brand-delete-hint">
                  Ejemplo: Si "{marcaAEliminar.nombre}" fue un error tipográfico,
                  puedes transferir sus productos a la marca correcta y la
                  duplicada se eliminará limpiamente.
                </small>
              </div>
            </div>
          )}

          {/* Botones de acción del modal de eliminación */}
          <div className="brand-modal-actions">
            <button
              type="button"
              className="btn btn-outline brand-modal-cancel"
              onClick={onClose}
              disabled={eliminando}
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={botonDeshabilitado}
              className="brand-btn-danger"
            >
              {textoConfirmar}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
