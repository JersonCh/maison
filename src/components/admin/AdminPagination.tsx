import { generarPaginasVisibles } from "@/lib/pagination";

interface Props {
  totalItems: number;
  startIndex: number;
  endIndex: number;
  currentPage: number;
  totalPages: number;
  itemLabel: string;
  onPageChange: (page: number) => void;
}

export default function AdminPagination({
  totalItems,
  startIndex,
  endIndex,
  currentPage,
  totalPages,
  itemLabel,
  onPageChange,
}: Readonly<Props>) {
  if (totalItems <= 0) return null;

  return (
    <div className="admin-pagination">
      <div className="admin-pagination-info">
        Mostrando <strong>{startIndex}–{endIndex}</strong> de{" "}
        <strong>{totalItems}</strong> {itemLabel}
        {totalPages > 1 && ` · Página ${currentPage} de ${totalPages}`}
      </div>

      {totalPages > 1 && (
        <div className="admin-pagination-controls">
          <button
            type="button"
            className="admin-page-btn"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            aria-label="Página anterior"
          >
            ← Anterior
          </button>

          {generarPaginasVisibles(currentPage, totalPages).map((item) =>
            typeof item === "number" ? (
              <button
                key={item}
                type="button"
                className={`admin-page-num ${currentPage === item ? "active" : ""}`}
                onClick={() => onPageChange(item)}
                aria-label={`Página ${item}`}
                aria-current={currentPage === item ? "page" : undefined}
              >
                {item}
              </button>
            ) : (
              <span key={item} className="admin-page-ellipsis" aria-hidden="true">
                …
              </span>
            ),
          )}

          <button
            type="button"
            className="admin-page-btn"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            aria-label="Página siguiente"
          >
            Siguiente →
          </button>
        </div>
      )}
    </div>
  );
}
