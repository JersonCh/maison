import { useState, useEffect, useRef, useCallback, type CSSProperties } from "react";
import Icon from "@/components/ui/Icon";

export interface CommercialCategoryItem {
  id: string;
  index: string;
  badge: string;
  tagline: string;
  title: string;
  description: string;
  image: string;
  link: string;
}

interface Props {
  categories: CommercialCategoryItem[];
  intervalMs?: number;
}

export default function CommercialCategoriesCarousel({
  categories,
  intervalMs = 3200,
}: Readonly<Props>) {
  const total = categories.length;
  // Duplicamos las tarjetas para lograr un bucle circular infinito fluido sin saltos visuales
  const extendedCategories = [...categories, ...categories];

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [disableTransition, setDisableTransition] = useState<boolean>(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const nextStep = useCallback(() => {
    setDisableTransition(false);
    setStepIndex((prev) => prev + 1);
  }, []);

  const prevStep = useCallback(() => {
    if (stepIndex <= 0) {
      setDisableTransition(true);
      setStepIndex(total);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setDisableTransition(false);
          setStepIndex(total - 1);
        });
      });
      return;
    }
    setDisableTransition(false);
    setStepIndex((prev) => prev - 1);
  }, [stepIndex, total]);

  const handleTransitionEnd = () => {
    if (stepIndex >= total) {
      setDisableTransition(true);
      setStepIndex(stepIndex % total);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setDisableTransition(false);
        });
      });
    }
  };

  useEffect(() => {
    if (total <= 1) return;
    const timer = setInterval(nextStep, intervalMs);
    return () => clearInterval(timer);
  }, [total, intervalMs, nextStep]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 45) nextStep();
    if (diff < -45) prevStep();
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const activeDot = stepIndex % total;

  const trackStyle = {
    "--step": stepIndex,
  } as CSSProperties;

  return (
    <div
      className="commercial-carousel-wrapper"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="commercial-carousel-viewport">
        <div
          className={`commercial-grid commercial-track${disableTransition ? " no-transition" : ""}`}
          style={trackStyle}
          onTransitionEnd={handleTransitionEnd}
          data-purpose="categories-grid"
        >
          {extendedCategories.map((cat, idx) => (
            <div className="commercial-slide" key={`${cat.id}-${idx}`}>
              <a
                href={cat.link}
                className="commercial-card group"
                data-purpose={`category-card-${cat.id}`}
                aria-label={`Explorar colección ${cat.title}`}
              >
                <img
                  src={cat.image}
                  alt={`Línea ${cat.title} - Maison des Parfums`}
                  loading="lazy"
                  decoding="async"
                  className="commercial-card-img"
                />

                <div className="commercial-card-overlay" />

                <div className="commercial-card-top">
                  <span className="commercial-card-index">{cat.index}</span>
                  <span className="commercial-card-badge">{cat.badge}</span>
                </div>

                <div className="commercial-card-bottom">
                  <p className="commercial-card-tagline">
                    <span className="commercial-card-dot" />
                    {cat.tagline}
                  </p>
                  <h3 className="commercial-card-heading">{cat.title}</h3>
                  <p className="commercial-card-desc">{cat.description}</p>
                  <div className="commercial-card-cta">
                    <span>Explorar Colección</span>
                    <span className="commercial-card-arrow">
                      <Icon name="arrow" size={14} />
                    </span>
                  </div>
                </div>
              </a>
            </div>
          ))}
        </div>
      </div>

      {total > 1 && (
        <div className="commercial-carousel-nav" aria-label="Controles de categorías comerciales">
          <button
            type="button"
            className="commercial-nav-btn"
            onClick={prevStep}
            aria-label="Ver categoría anterior"
          >
            ‹
          </button>

          <div className="commercial-nav-dots">
            {categories.map((cat, idx) => (
              <button
                key={cat.id}
                type="button"
                className={`commercial-nav-dot${activeDot === idx ? " active" : ""}`}
                onClick={() => {
                  setDisableTransition(false);
                  setStepIndex(idx);
                }}
                aria-label={`Ir a ${cat.title}`}
                aria-current={activeDot === idx ? "true" : undefined}
              />
            ))}
          </div>

          <button
            type="button"
            className="commercial-nav-btn"
            onClick={nextStep}
            aria-label="Ver siguiente categoría"
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}
