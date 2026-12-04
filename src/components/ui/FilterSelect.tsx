import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Icon from "@/components/ui/Icon";

export interface FilterSelectOption {
  value: string;
  label: string;
}

interface Props {
  id?: string;
  ariaLabel?: string;
  value: string;
  options: FilterSelectOption[];
  onChange: (value: string) => void;
  variant?: "filter" | "sort";
  searchable?: boolean;
  searchPlaceholder?: string;
  align?: "left" | "right";
}

function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function FilterSelect({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  variant = "filter",
  searchable = false,
  searchPlaceholder = "Buscar...",
  align = "left",
}: Props) {
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const showSearch = searchable && options.length > 8;

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? options[0],
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    if (!showSearch) return options;
    const normalized = normalizeSearchText(query);
    if (!normalized) return options;
    return options.filter((opt) =>
      normalizeSearchText(opt.label).includes(normalized),
    );
  }, [options, query, showSearch]);

  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    setQuery("");
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  };

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        closeMenu(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const selectedIdx = filteredOptions.findIndex((opt) => opt.value === value);
    setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);

    if (
      showSearch &&
      typeof window !== "undefined" &&
      window.matchMedia?.("(pointer: fine)").matches
    ) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [open, showSearch]);

  useEffect(() => {
    if (!open) return;
    setHighlightedIndex((prev) => {
      if (filteredOptions.length === 0) return -1;
      return Math.min(Math.max(prev, 0), filteredOptions.length - 1);
    });
  }, [filteredOptions.length, open]);

  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({ block: "nearest" });
  }, [highlightedIndex, open]);

  const handleSelectOption = (optionValue: string) => {
    onChange(optionValue);
    closeMenu(true);
  };

  const handleNavigationKey = (
    event: KeyboardEvent<HTMLElement>,
    fromSearchInput: boolean,
  ) => {
    const key = event.key;

    if (key === "Escape") {
      event.preventDefault();
      closeMenu(true);
      return;
    }

    if (key === "Tab") {
      closeMenu(false);
      return;
    }

    if (!open) {
      if (
        key === "ArrowDown" ||
        key === "ArrowUp" ||
        key === "Enter" ||
        key === " "
      ) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (key === "ArrowDown") {
      event.preventDefault();
      if (filteredOptions.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % filteredOptions.length);
      }
      return;
    }

    if (key === "ArrowUp") {
      event.preventDefault();
      if (filteredOptions.length > 0) {
        setHighlightedIndex((prev) =>
          prev <= 0 ? filteredOptions.length - 1 : prev - 1,
        );
      }
      return;
    }

    if (key === "Home" && !fromSearchInput) {
      event.preventDefault();
      if (filteredOptions.length > 0) setHighlightedIndex(0);
      return;
    }

    if (key === "End" && !fromSearchInput) {
      event.preventDefault();
      if (filteredOptions.length > 0) {
        setHighlightedIndex(filteredOptions.length - 1);
      }
      return;
    }

    if (key === "Enter") {
      event.preventDefault();
      const activeOption = filteredOptions[highlightedIndex];
      if (activeOption) {
        handleSelectOption(activeOption.value);
      }
      return;
    }

    if (key === " " && !fromSearchInput) {
      event.preventDefault();
      closeMenu(false);
    }
  };

  const rootClasses = [
    "maison-select",
    `maison-select--${variant}`,
    open ? "is-open" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const isFilterActive = variant === "filter" && value !== "";
  const triggerClasses = [
    "maison-select-trigger",
    isFilterActive ? "is-active" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const menuClasses = [
    "maison-select-menu",
    align === "right" ? "maison-select-menu--right" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div ref={rootRef} className={rootClasses}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={triggerClasses}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        onClick={() => {
          if (open) {
            closeMenu(false);
          } else {
            setOpen(true);
          }
        }}
        onKeyDown={(e) => handleNavigationKey(e, false)}
      >
        <span className="maison-select-value">
          {selectedOption?.label ?? ""}
        </span>
        <svg
          className="maison-select-chevron"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className={menuClasses}>
          {showSearch && (
            <div className="maison-select-search">
              <Icon name="search" size={12} />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => handleNavigationKey(e, true)}
              />
              {query && (
                <button
                  type="button"
                  className="maison-select-search-clear"
                  aria-label="Limpiar búsqueda"
                  onClick={() => {
                    setQuery("");
                    searchInputRef.current?.focus();
                  }}
                >
                  <Icon name="close" size={11} />
                </button>
              )}
            </div>
          )}

          <div
            id={listboxId}
            role="listbox"
            className="maison-select-list"
            tabIndex={-1}
            onKeyDown={(e) => handleNavigationKey(e, false)}
          >
            {filteredOptions.length === 0 ? (
              <div className="maison-select-empty">Sin resultados</div>
            ) : (
              filteredOptions.map((option, index) => {
                const isSelected = option.value === value;
                const isHighlighted = index === highlightedIndex;
                const optionClasses = [
                  "maison-select-option",
                  isSelected ? "is-selected" : "",
                  isHighlighted ? "is-highlighted" : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <button
                    key={`${option.value}-${option.label}`}
                    ref={(el) => {
                      optionRefs.current[index] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={optionClasses}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => handleSelectOption(option.value)}
                  >
                    <span className="maison-select-option-label">
                      {option.label}
                    </span>
                    {isSelected && (
                      <span className="maison-select-check" aria-hidden="true">
                        <Icon name="check" size={13} />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
