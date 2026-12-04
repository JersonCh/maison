import Icon from "@/components/ui/Icon";
import FilterSelect, { type FilterSelectOption } from "@/components/ui/FilterSelect";

interface Props {
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  onClearSearch: () => void;
  searchPlaceholder: string;
  hasActiveFilters: boolean;
  onOpenFilters: () => void;
  sort: string;
  sortOptions: FilterSelectOption[];
  sortAriaLabel: string;
  onSortChange: (value: string) => void;
}

export default function CatalogToolbar({
  searchInput,
  onSearchInputChange,
  onClearSearch,
  searchPlaceholder,
  hasActiveFilters,
  onOpenFilters,
  sort,
  sortOptions,
  sortAriaLabel,
  onSortChange,
}: Readonly<Props>) {
  return (
    <div className="catalog-toolbar">
      <div className="catalog-search">
        <Icon name="search" />
        <input
          value={searchInput}
          onChange={(e) => onSearchInputChange(e.target.value)}
          placeholder={searchPlaceholder}
        />
        {searchInput && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={onClearSearch}
            aria-label="Borrar búsqueda"
          >
            <Icon name="close" size={13} />
          </button>
        )}
      </div>

      <button
        className="filter-mobile"
        onClick={onOpenFilters}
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
          ariaLabel={sortAriaLabel}
          value={sort}
          options={sortOptions}
          onChange={onSortChange}
        />
      </div>
    </div>
  );
}
