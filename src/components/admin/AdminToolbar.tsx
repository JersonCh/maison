import type { ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import FilterSelect, { type FilterSelectOption } from "@/components/ui/FilterSelect";

export interface AdminToolbarFilter {
  id: string;
  ariaLabel: string;
  value: string;
  options: FilterSelectOption[];
  onChange: (value: string) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
}

interface Props {
  searchValue: string;
  searchPlaceholder: string;
  onSearchChange: (value: string) => void;
  filters: AdminToolbarFilter[];
  showReset: boolean;
  onReset: () => void;
  actions: ReactNode;
}

export default function AdminToolbar({
  searchValue,
  searchPlaceholder,
  onSearchChange,
  filters,
  showReset,
  onReset,
  actions,
}: Readonly<Props>) {
  return (
    <div className="admin-tools admin-tools--catalog">
      <div className="admin-tools-top">
        <div className="catalog-search">
          <Icon name="search" />
          <input
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label={searchPlaceholder}
          />
          {searchValue && (
            <button
              type="button"
              className="admin-search-clear"
              aria-label="Borrar búsqueda"
              onClick={() => onSearchChange("")}
            >
              <Icon name="close" size={12} />
            </button>
          )}
        </div>

        <div className="admin-tools-actions">{actions}</div>
      </div>

      <div className="admin-filters-row">
        {filters.map((f) => (
          <div className="admin-filter-item" key={f.id}>
            <FilterSelect
              ariaLabel={f.ariaLabel}
              value={f.value}
              options={f.options}
              onChange={f.onChange}
              searchable={f.searchable}
              searchPlaceholder={f.searchPlaceholder}
            />
          </div>
        ))}

        {showReset && (
          <button
            type="button"
            className="admin-filter-reset"
            onClick={onReset}
            title="Restablecer todos los filtros y búsqueda"
          >
            <Icon name="close" size={10} />
            <span>Limpiar filtros</span>
          </button>
        )}
      </div>
    </div>
  );
}
