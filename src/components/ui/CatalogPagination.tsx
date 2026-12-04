import { generarPaginasVisibles } from "@/lib/pagination";

interface Props {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  ariaLabel: string;
}

export default function CatalogPagination({
  currentPage,
  totalPages,
  onPageChange,
  ariaLabel,
}: Readonly<Props>) {
  if (totalPages <= 1) return null;

  return (
    <nav className="pagination-container" aria-label={ariaLabel}>
      <div className="pagination-controls">
        <button
          type="button"
          className="pagination-btn"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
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
                onClick={() => onPageChange(item)}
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
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Página siguiente"
        >
          Siguiente →
        </button>
      </div>
    </nav>
  );
}
