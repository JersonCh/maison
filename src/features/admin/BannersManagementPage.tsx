import React, { useState, useEffect, useMemo, useRef } from "react";
import type { BannerAdminItem } from "@/lib/database/bannersAdmin";
import Icon from "@/components/ui/Icon";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { optimizarImagenParaWebP } from "@/lib/imageOptimization";

interface Props {
  onMostrarToast: (mensaje: string) => void;
}

type FiltroEstadoBanner = "todas" | "activas" | "pausadas";
type UbicacionBanner = "hero_home" | "promo_mitad";

const BANNER_MEDIA_GUIDES: Record<
  UbicacionBanner,
  { desktopLabel: string; desktopHint: string; mobileHint: string }
> = {
  hero_home: {
    desktopLabel: "Fotografía Panorámica (Escritorio / Laptops) *",
    desktopHint: "Recomendado: 1920 × 820 px (21:9, o 1440 × 680 px) · WebP o JPG",
    mobileHint: "Recomendado: 1080 × 1440 px (3:4 vertical). Si se omite, se adapta la de escritorio.",
  },
  promo_mitad: {
    desktopLabel: "Fotografía del Banner Intermedio *",
    desktopHint: "Recomendado: 1200 × 1200 px (1:1 cuadrado) o 1080 × 1350 px (4:5) · WebP o JPG",
    mobileHint: "Opcional: el banner intermedio usa la foto principal en escritorio y móvil.",
  },
};

function getModalTitle(esEdicion: boolean, ubicacion: UbicacionBanner): string {
  if (ubicacion === "promo_mitad") {
    return esEdicion ? "Editar Banner Intermedio" : "Nuevo Banner Intermedio";
  }
  return esEdicion ? "Editar Diapositiva Hero" : "Nueva Diapositiva Hero";
}

interface BannerPreviewProps {
  ubicacion: UbicacionBanner;
  titulo: string;
  subtitulo: string;
  descripcion: string;
  textoBoton: string;
  imagenDesktop: string;
  imagenMobile: string;
}

function PreviewImagePlaceholder() {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "rgba(255, 255, 255, 0.35)",
        fontSize: "11px",
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        textAlign: "center",
        padding: "12px",
      }}
    >
      [ Fotografía no seleccionada ]
    </div>
  );
}

function PromoSplitPreview({
  titulo,
  subtitulo,
  descripcion,
  textoBoton,
  imagenDesktop,
}: Readonly<Omit<BannerPreviewProps, "ubicacion" | "imagenMobile">>) {
  const eyebrow = descripcion ? subtitulo : "";
  const body = descripcion || subtitulo;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        background: "var(--ink)",
        color: "var(--white)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: "24px 26px",
        }}
      >
        {eyebrow && (
          <p
            style={{
              margin: "0 0 8px 0",
              color: "var(--gold)",
              fontSize: "9px",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              fontWeight: 600,
            }}
          >
            {eyebrow}
          </p>
        )}
        <h4
          style={{
            margin: "0 0 10px 0",
            fontFamily: "var(--serif)",
            fontSize: "24px",
            color: "#ffffff",
            fontWeight: 500,
            lineHeight: "1.05",
          }}
        >
          {titulo || "Tu aroma habla antes que tú"}
        </h4>
        {body && (
          <p
            style={{
              margin: "0 0 16px 0",
              color: "#c8c4bb",
              fontSize: "11px",
              lineHeight: "1.55",
            }}
          >
            {body}
          </p>
        )}
        {textoBoton && (
          <span
            className="btn btn-outline"
            style={{
              minHeight: "34px",
              padding: "0 14px",
              fontSize: "10px",
              color: "var(--gold-light)",
              borderColor: "currentColor",
              pointerEvents: "none",
            }}
          >
            {textoBoton} →
          </span>
        )}
      </div>

      <div
        style={{
          position: "relative",
          aspectRatio: "1 / 1",
          overflow: "hidden",
          background: "#161814",
        }}
      >
        {imagenDesktop ? (
          <img
            src={imagenDesktop}
            alt={titulo || "Preview banner intermedio"}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center",
              display: "block",
            }}
          />
        ) : (
          <PreviewImagePlaceholder />
        )}
      </div>
    </div>
  );
}

function HeroDesktopPreview({
  titulo,
  subtitulo,
  descripcion,
  textoBoton,
  imagenDesktop,
}: Readonly<Omit<BannerPreviewProps, "ubicacion" | "imagenMobile">>) {
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: "21 / 9",
        background: "var(--ink)",
        overflow: "hidden",
      }}
    >
      {imagenDesktop ? (
        <img
          src={imagenDesktop}
          alt={titulo || "Preview escritorio 21:9"}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center",
          }}
        />
      ) : (
        <PreviewImagePlaceholder />
      )}

      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          background:
            "linear-gradient(90deg, rgba(8,9,8,0.95) 0%, rgba(8,9,8,0.72) 40%, rgba(8,9,8,0.13) 72%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "absolute",
          zIndex: 2,
          left: "6.5%",
          top: "50%",
          transform: "translateY(-50%)",
          maxWidth: "46%",
        }}
      >
        {subtitulo && (
          <p
            style={{
              margin: "0 0 5px 0",
              color: "var(--gold)",
              fontSize: "9px",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              fontWeight: 600,
            }}
          >
            {subtitulo}
          </p>
        )}
        <h4
          style={{
            margin: "0 0 8px 0",
            fontFamily: "var(--serif)",
            fontSize: "18px",
            color: "#ffffff",
            fontWeight: 500,
            lineHeight: "1.05",
          }}
        >
          {titulo || "Título de la fragancia"}
        </h4>
        {descripcion && (
          <p
            style={{
              margin: "0 0 12px 0",
              color: "#d8d4cb",
              fontSize: "10.5px",
              lineHeight: "1.45",
            }}
          >
            {descripcion}
          </p>
        )}
        {textoBoton && (
          <span
            className="btn btn-gold"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              minHeight: "30px",
              fontSize: "9.5px",
              padding: "5px 12px",
              pointerEvents: "none",
            }}
          >
            {textoBoton} →
          </span>
        )}
      </div>
    </div>
  );
}

function HeroMobilePreview({
  titulo,
  subtitulo,
  descripcion,
  textoBoton,
  imagenDesktop,
  imagenMobile,
}: Readonly<Omit<BannerPreviewProps, "ubicacion">>) {
  const imagenActiva = imagenMobile || imagenDesktop;

  return (
    <div style={{ background: "#141612", padding: "16px" }}>
      <div
        style={{
          maxWidth: "240px",
          margin: "0 auto",
          position: "relative",
          aspectRatio: "3 / 4",
          borderRadius: "6px",
          overflow: "hidden",
          background: "var(--ink)",
          boxShadow: "0 10px 28px rgba(0, 0, 0, 0.35)",
        }}
      >
        {imagenActiva ? (
          <img
            src={imagenActiva}
            alt={titulo || "Preview móvil 3:4"}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center",
            }}
          />
        ) : (
          <PreviewImagePlaceholder />
        )}

        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            background:
              "linear-gradient(0deg, rgba(8,9,8,0.92) 0%, rgba(8,9,8,0.45) 45%, transparent 75%)",
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            position: "absolute",
            zIndex: 2,
            left: "14px",
            right: "14px",
            bottom: "16px",
          }}
        >
          {subtitulo && (
            <p
              style={{
                margin: "0 0 4px 0",
                color: "var(--gold)",
                fontSize: "7.5px",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                fontWeight: 600,
              }}
            >
              {subtitulo}
            </p>
          )}
          <h4
            style={{
              margin: "0 0 6px 0",
              fontFamily: "var(--serif)",
              fontSize: "16px",
              color: "#ffffff",
              fontWeight: 500,
              lineHeight: "1.08",
            }}
          >
            {titulo || "Título de la fragancia"}
          </h4>
          {descripcion && (
            <p
              style={{
                margin: "0 0 10px 0",
                color: "#d8d4cb",
                fontSize: "9px",
                lineHeight: "1.4",
              }}
            >
              {descripcion}
            </p>
          )}
          {textoBoton && (
            <span
              className="btn btn-gold"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                minHeight: "26px",
                fontSize: "8.5px",
                padding: "4px 10px",
                pointerEvents: "none",
              }}
            >
              {textoBoton} →
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function BannerLivePreview(props: Readonly<BannerPreviewProps>) {
  const [vistaPreview, setVistaPreview] = useState<"desktop" | "mobile">("desktop");
  const esPromo = props.ubicacion === "promo_mitad";
  const labelHeader = esPromo
    ? "Previsualización en tiempo real (Banner Intermedio · 50/50 · 1:1)"
    : "Previsualización en tiempo real (Portada 21:9)";

  return (
    <div
      style={{
        borderRadius: "4px",
        border: "1px solid var(--line)",
        overflow: "hidden",
        background: "var(--ivory)",
      }}
    >
      <div
        style={{
          padding: "8px 14px",
          background: "rgba(10, 11, 10, 0.03)",
          borderBottom: "1px solid var(--line)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            fontSize: "11px",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "var(--muted)",
            fontWeight: 600,
          }}
        >
          {labelHeader}
        </span>

        {!esPromo && (
          <div className="brands-tabs">
            <button
              type="button"
              className={`brands-tab-btn${vistaPreview === "desktop" ? " is-active" : ""}`}
              style={{ padding: "4px 10px", fontSize: "11px" }}
              onClick={() => setVistaPreview("desktop")}
            >
              Escritorio 21:9
            </button>
            <button
              type="button"
              className={`brands-tab-btn${vistaPreview === "mobile" ? " is-active" : ""}`}
              style={{ padding: "4px 10px", fontSize: "11px" }}
              onClick={() => setVistaPreview("mobile")}
            >
              Móvil 3:4
            </button>
          </div>
        )}
      </div>

      {esPromo && (
        <PromoSplitPreview
          titulo={props.titulo}
          subtitulo={props.subtitulo}
          descripcion={props.descripcion}
          textoBoton={props.textoBoton}
          imagenDesktop={props.imagenDesktop}
        />
      )}

      {!esPromo && vistaPreview === "desktop" && (
        <HeroDesktopPreview
          titulo={props.titulo}
          subtitulo={props.subtitulo}
          descripcion={props.descripcion}
          textoBoton={props.textoBoton}
          imagenDesktop={props.imagenDesktop}
        />
      )}

      {!esPromo && vistaPreview === "mobile" && (
        <HeroMobilePreview
          titulo={props.titulo}
          subtitulo={props.subtitulo}
          descripcion={props.descripcion}
          textoBoton={props.textoBoton}
          imagenDesktop={props.imagenDesktop}
          imagenMobile={props.imagenMobile}
        />
      )}
    </div>
  );
}

interface BannerImageUploadSlotProps {
  label: string;
  hint: string;
  value: string;
  aspectRatio: string;
  thumbWidth: string;
  uploading: boolean;
  allowRemove?: boolean;
  onSelectFile: (file: File) => void;
  onRemove?: () => void;
}

function BannerImageStatusInfo({ value }: Readonly<{ value: string }>) {
  const isStoredInR2 = value.startsWith("/api/images/");
  if (isStoredInR2) {
    const fileName = value.split("/").pop() || "imagen.webp";
    return (
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: "12px", fontWeight: 600, color: "#166534" }}>
          ✓ Guardada en Cloudflare R2
        </div>
        <div
          style={{
            fontSize: "11px",
            color: "var(--muted)",
            marginTop: "2px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={fileName}
        >
          {fileName}
        </div>
      </div>
    );
  }

  return (
    <div style={{ minWidth: 0, flex: 1 }}>
      <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--gold-deep)" }}>
        Imagen externa temporal
      </div>
      <div style={{ fontSize: "11px", color: "var(--muted)", marginTop: "2px" }}>
        Sube un archivo para alojarla en R2
      </div>
    </div>
  );
}

function BannerImageUploadSlot({
  label,
  hint,
  value,
  aspectRatio,
  thumbWidth,
  uploading,
  allowRemove = false,
  onSelectFile,
  onRemove,
}: Readonly<BannerImageUploadSlotProps>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDropFile = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && !uploading) {
      onSelectFile(file);
    }
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          flexWrap: "wrap",
          marginBottom: "6px",
        }}
      >
        <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink)" }}>
          {label}
        </span>
        <small style={{ color: "var(--muted)", fontSize: "11px" }}>{hint}</small>
      </div>

      <input
        type="file"
        ref={inputRef}
        accept="image/webp,image/jpeg,image/png,image/avif"
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onSelectFile(file);
          e.target.value = "";
        }}
      />

      {value ? (
        <div
          style={{
            background: "var(--white)",
            border: "1px solid var(--line)",
            borderRadius: "4px",
            padding: "10px 12px",
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <img
            src={value}
            alt={label}
            style={{
              width: thumbWidth,
              aspectRatio,
              objectFit: "cover",
              objectPosition: "center",
              borderRadius: "3px",
              background: "var(--ink)",
              flexShrink: 0,
            }}
          />

          <BannerImageStatusInfo value={value} />

          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              style={{
                whiteSpace: "nowrap",
                minHeight: "34px",
                padding: "6px 12px",
                fontSize: "11.5px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Icon name="upload" size={13} />
              {uploading ? "Subiendo..." : "Cambiar imagen"}
            </button>

            {allowRemove && onRemove && (
              <button
                type="button"
                onClick={onRemove}
                disabled={uploading}
                aria-label="Quitar imagen móvil"
                style={{
                  background: "transparent",
                  border: "1px solid var(--line)",
                  borderRadius: "3px",
                  padding: "6px 10px",
                  fontSize: "11.5px",
                  color: "var(--muted)",
                  cursor: uploading ? "not-allowed" : "pointer",
                }}
              >
                Quitar
              </button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDropFile}
          disabled={uploading}
          style={{
            width: "100%",
            border: dragging ? "1.5px dashed var(--gold-deep)" : "1.5px dashed #cfc9ba",
            background: dragging ? "rgba(215, 173, 87, 0.08)" : "var(--white)",
            padding: "18px 16px",
            borderRadius: "4px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
            cursor: uploading ? "not-allowed" : "pointer",
            color: "var(--ink)",
            transition: "border-color 0.15s ease, background-color 0.15s ease",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "12.5px",
              fontWeight: 600,
            }}
          >
            <Icon name="upload" size={16} />
            {uploading ? "Optimizando y subiendo a R2..." : "Seleccionar o arrastrar fotografía"}
          </span>
          <small style={{ fontSize: "11px", color: "var(--muted)" }}>
            Formatos WebP, JPG, PNG o AVIF · Optimización automática
          </small>
        </button>
      )}
    </div>
  );
}

function BannerLocationTabs({
  ubicacion,
  onChange,
}: Readonly<{
  ubicacion: UbicacionBanner;
  onChange: (u: UbicacionBanner) => void;
}>) {
  const tabs: { id: UbicacionBanner; label: string }[] = [
    { id: "hero_home", label: "Carrusel Hero (Portada)" },
    { id: "promo_mitad", label: "Banner Intermedio" },
  ];

  return (
    <div className="brands-tabs" style={{ marginBottom: "20px" }}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={`brands-tab-btn${ubicacion === tab.id ? " is-active" : ""}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

function BannerMetricsBar({
  totalBanners,
  bannersActivos,
  bannersInactivos,
  filtroEstado,
  onSelectFiltro,
}: Readonly<{
  totalBanners: number;
  bannersActivos: number;
  bannersInactivos: number;
  filtroEstado: FiltroEstadoBanner;
  onSelectFiltro: (filtro: FiltroEstadoBanner) => void;
}>) {
  const cards: {
    id: FiltroEstadoBanner;
    label: string;
    count: number;
    hint: string;
    accentColor: string;
  }[] = [
    {
      id: "todas",
      label: "Total de diapositivas",
      count: totalBanners,
      hint: "En catálogo de banners",
      accentColor: "var(--ink)",
    },
    {
      id: "activas",
      label: "En rotación (Portada)",
      count: bannersActivos,
      hint: "Visibles para el cliente",
      accentColor: "#166534",
    },
    {
      id: "pausadas",
      label: "En reserva (Pausadas)",
      count: bannersInactivos,
      hint: "Campañas estacionales",
      accentColor: "var(--gold-deep)",
    },
  ];

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: "16px",
        marginBottom: "28px",
      }}
    >
      {cards.map((card) => {
        const isActive = filtroEstado === card.id;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectFiltro(card.id)}
            style={{
              background: isActive ? "var(--ivory)" : "var(--white)",
              border: isActive
                ? "1px solid var(--gold-deep)"
                : "1px solid var(--line)",
              borderRadius: "4px",
              padding: "18px 20px",
              textAlign: "left",
              cursor: "pointer",
              transition:
                "border-color 0.18s ease, background-color 0.18s ease",
            }}
          >
            <small
              style={{
                color: card.accentColor,
                textTransform: "uppercase",
                fontSize: "10.5px",
                letterSpacing: "0.1em",
                fontWeight: isActive ? 700 : 500,
              }}
            >
              {card.label}
            </small>
            <div
              style={{
                fontFamily: "var(--serif)",
                fontSize: "28px",
                color: card.accentColor,
                marginTop: "4px",
              }}
            >
              {card.count}
            </div>
            <small style={{ color: "var(--muted)", fontSize: "11.5px" }}>
              {card.hint}
            </small>
          </button>
        );
      })}
    </div>
  );
}

export default function BannersManagementPage({
  onMostrarToast,
}: Readonly<Props>) {
  const [banners, setBanners] = useState<BannerAdminItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [ubicacion, setUbicacion] = useState<UbicacionBanner>("hero_home");
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstadoBanner>("todas");
  const mediaGuide = BANNER_MEDIA_GUIDES[ubicacion];

  // Modal de edición / creación
  const [modalAbierto, setModalAbierto] = useState(false);
  const [bannerEnEdicion, setBannerEnEdicion] = useState<BannerAdminItem | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorModal, setErrorModal] = useState<string | null>(null);

  // Formulario
  const [titulo, setTitulo] = useState("");
  const [subtitulo, setSubtitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [textoBoton, setTextoBoton] = useState("Ver Novedades");
  const [enlaceUrl, setEnlaceUrl] = useState("/perfumes");
  const [imagenDesktop, setImagenDesktop] = useState("");
  const [imagenMobile, setImagenMobile] = useState("");
  const [activo, setActivo] = useState(true);

  // Estados de carga de imagen
  const [subiendoDesktop, setSubiendoDesktop] = useState(false);
  const [subiendoMobile, setSubiendoMobile] = useState(false);

  // Modal de confirmación para eliminar
  const [bannerAEliminar, setBannerAEliminar] = useState<BannerAdminItem | null>(null);
  const [eliminando, setEliminando] = useState(false);

  // Cargar banners desde la API
  const cargarBanners = async (targetUbicacion: UbicacionBanner = ubicacion) => {
    try {
      setCargando(true);
      const resp = await fetch(`/api/admin/banners?ubicacion=${targetUbicacion}`);
      if (resp.ok) {
        const data = await resp.json();
        setBanners(data.banners || []);
      } else {
        onMostrarToast("⚠ No se pudieron cargar las diapositivas.");
      }
    } catch (err) {
      onMostrarToast("⚠ Error de comunicación al consultar el carrusel.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    setFiltroEstado("todas");
    void cargarBanners(ubicacion);
  }, [ubicacion]);

  // Métricas
  const totalBanners = banners.length;
  const bannersActivos = useMemo(() => banners.filter((b) => b.activo).length, [banners]);
  const bannersInactivos = totalBanners - bannersActivos;

  const bannersFiltrados = useMemo(() => {
    if (filtroEstado === "activas") return banners.filter((b) => b.activo);
    if (filtroEstado === "pausadas") return banners.filter((b) => !b.activo);
    return banners;
  }, [banners, filtroEstado]);

  // Abrir modal para crear
  const handleAbrirCrear = () => {
    setBannerEnEdicion(null);
    setTitulo("");
    if (ubicacion === "promo_mitad") {
      setSubtitulo("El arte de elegir bien");
      setDescripcion("");
      setTextoBoton("Hablar con un asesor");
      setEnlaceUrl("/contacto");
    } else {
      setSubtitulo("Casas de autor y alta perfumería europea");
      setDescripcion("Descubre aromas que trascienden el tiempo y convierten tu esencia en una firma inolvidable.");
      setTextoBoton("Explorar catálogo");
      setEnlaceUrl("/perfumes");
    }
    setImagenDesktop("");
    setImagenMobile("");
    setActivo(true);
    setErrorModal(null);
    setModalAbierto(true);
  };

  // Abrir modal para editar
  const handleAbrirEditar = (b: BannerAdminItem) => {
    setBannerEnEdicion(b);
    setTitulo(b.titulo || "");
    setSubtitulo(b.subtitulo || "");
    setDescripcion(b.descripcion || "");
    setTextoBoton(b.texto_boton || "Explorar catálogo");
    setEnlaceUrl(b.enlace_url || "/perfumes");
    setImagenDesktop(b.imagen_desktop || "");
    setImagenMobile(b.imagen_mobile || "");
    setActivo(b.activo);
    setErrorModal(null);
    setModalAbierto(true);
  };

  // Subir imagen a Cloudflare R2
  const handleSubirArchivo = async (
    file: File,
    destino: "desktop" | "mobile"
  ) => {
    const setSubiendo = destino === "desktop" ? setSubiendoDesktop : setSubiendoMobile;
    setSubiendo(true);
    setErrorModal(null);

    try {
      // Optimizar banner automáticamente antes de enviar a R2 (< 1 MB)
      const archivoOptimizado = await optimizarImagenParaWebP(file, {
        maxAncho: destino === "desktop" ? 1920 : 1080,
        maxAlto: destino === "desktop" ? 1200 : 1440,
        calidadInicial: 0.85,
        maxBytes: 1024 * 1024,
      });

      const formData = new FormData();
      formData.append("file", archivoOptimizado);
      formData.append("carpeta", "banners");
      formData.append("slot", destino);
      if (titulo.trim()) {
        formData.append("nombre_producto", titulo.trim());
      }

      const resp = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await resp.json();

      if (!resp.ok) {
        throw new Error(data.error || "No se pudo subir la imagen.");
      }

      if (destino === "desktop") {
        setImagenDesktop(data.url);
      } else {
        setImagenMobile(data.url);
      }
      onMostrarToast("✓ Fotografía cargada exitosamente a R2.");
    } catch (err: any) {
      setErrorModal(err.message || "Error al subir la fotografía.");
    } finally {
      setSubiendo(false);
    }
  };

  // Guardar diapositiva (Crear o Actualizar)
  const handleGuardarBanner = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!titulo.trim()) {
      setErrorModal("El título principal de la diapositiva es obligatorio.");
      return;
    }

    if (!imagenDesktop.trim()) {
      setErrorModal("Debes subir una fotografía principal antes de guardar.");
      return;
    }

    setGuardando(true);
    setErrorModal(null);

    try {
      const esEdicion = Boolean(bannerEnEdicion);
      const url = "/api/admin/banners";
      const method = esEdicion ? "PUT" : "POST";

      const payload = {
        id: bannerEnEdicion?.id,
        ubicacion,
        titulo: titulo.trim(),
        subtitulo: subtitulo.trim() || null,
        descripcion: descripcion.trim() || null,
        texto_boton: textoBoton.trim() || null,
        enlace_url: enlaceUrl.trim() || null,
        imagen_desktop: imagenDesktop.trim(),
        imagen_mobile: imagenMobile.trim() || null,
        activo,
      };

      const resp = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await resp.json();

      if (!resp.ok) {
        throw new Error(data.error || "Error al guardar la diapositiva.");
      }

      onMostrarToast(
        esEdicion
          ? "✓ Diapositiva actualizada correctamente."
          : "✓ Nueva diapositiva añadida al carrusel."
      );
      setModalAbierto(false);
      await cargarBanners(ubicacion);
    } catch (err: any) {
      setErrorModal(err.message || "Error de conexión con el servidor.");
    } finally {
      setGuardando(false);
    }
  };

  // Alternar estado activo / inactivo
  const handleAlternarEstado = async (b: BannerAdminItem) => {
    const nuevoEstado = !b.activo;
    try {
      const resp = await fetch("/api/admin/banners", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle",
          id: b.id,
          activo: nuevoEstado,
        }),
      });

      if (resp.ok) {
        setBanners((prev) =>
          prev.map((item) => (item.id === b.id ? { ...item, activo: nuevoEstado } : item))
        );
        onMostrarToast(
          nuevoEstado
            ? `✓ "${b.titulo}" activada en la portada.`
            : `✓ "${b.titulo}" pausada de la portada.`
        );
      } else {
        onMostrarToast("⚠ No se pudo cambiar el estado de la diapositiva.");
      }
    } catch {
      onMostrarToast("⚠ Error de comunicación con el servidor.");
    }
  };

  // Reordenar diapositivas (subir / bajar)
  const handleMoverOrden = async (index: number, direccion: "arriba" | "abajo") => {
    if (direccion === "arriba" && index === 0) return;
    if (direccion === "abajo" && index === banners.length - 1) return;

    const nuevoIndex = direccion === "arriba" ? index - 1 : index + 1;
    const nuevaLista = [...banners];
    const [elemento] = nuevaLista.splice(index, 1);
    nuevaLista.splice(nuevoIndex, 0, elemento);

    // Reasignar orden 0, 1, 2...
    const ordenes = nuevaLista.map((item, idx) => ({ id: item.id, orden: idx }));
    setBanners(nuevaLista.map((item, idx) => ({ ...item, orden: idx })));

    try {
      const resp = await fetch("/api/admin/banners", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reorder",
          ordenes,
        }),
      });

      if (resp.ok) {
        onMostrarToast("✓ Orden de diapositivas actualizado en portada.");
      } else {
        onMostrarToast("⚠ Error al guardar el nuevo orden.");
        await cargarBanners();
      }
    } catch {
      onMostrarToast("⚠ Error de comunicación al reordenar.");
      await cargarBanners();
    }
  };

  // Confirmar eliminación definitiva
  const handleConfirmarEliminar = async () => {
    if (!bannerAEliminar) return;
    setEliminando(true);

    try {
      const resp = await fetch(`/api/admin/banners?id=${bannerAEliminar.id}`, {
        method: "DELETE",
      });

      const data = await resp.json();

      if (resp.ok) {
        setBanners((prev) => prev.filter((b) => b.id !== bannerAEliminar.id));
        onMostrarToast("✓ Diapositiva retirada del catálogo oficial.");
        setBannerAEliminar(null);
      } else {
        onMostrarToast(`⚠ ${data.error || "Error al eliminar la diapositiva."}`);
      }
    } catch {
      onMostrarToast("⚠ Error de conexión al eliminar.");
    } finally {
      setEliminando(false);
    }
  };

  return (
    <div className="admin-banners-view" style={{ animation: "fadeIn 0.2s ease-out" }}>
      {/* 1. BARRA SUPERIOR DE ACCIONES */}
      <div className="brands-top-bar">
        <p className="brands-top-desc">
          Controla las diapositivas del carrusel principal y el banner promocional intermedio de la portada.
        </p>

        <button
          type="button"
          className="btn btn-gold"
          onClick={handleAbrirCrear}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "11px 22px",
            fontSize: "13px",
            boxShadow: "0 4px 14px rgba(150, 108, 40, 0.25)",
          }}
        >
          <Icon name="plus" size={15} />
          Nueva Diapositiva
        </button>
      </div>

      {/* 1B. SELECTOR DE UBICACIÓN */}
      <BannerLocationTabs ubicacion={ubicacion} onChange={setUbicacion} />

      {/* 2. TARJETAS DE MÉTRICAS (ACTÚAN COMO FILTRO) */}
      <BannerMetricsBar
        totalBanners={totalBanners}
        bannersActivos={bannersActivos}
        bannersInactivos={bannersInactivos}
        filtroEstado={filtroEstado}
        onSelectFiltro={setFiltroEstado}
      />

      {/* 3. LISTADO EDITORIAL DE DIAPOSITIVAS */}
      {cargando ? (
        <div
          style={{
            padding: "60px 20px",
            textAlign: "center",
            background: "var(--white)",
            border: "1px solid var(--line)",
            borderRadius: "4px",
          }}
        >
          <div
            style={{
              width: "28px",
              height: "28px",
              border: "2px solid var(--line)",
              borderTopColor: "var(--gold)",
              borderRadius: "50%",
              margin: "0 auto 14px",
              animation: "spin 0.8s linear infinite",
            }}
          />
          <p style={{ margin: 0, color: "var(--muted)", fontSize: "13.5px" }}>
            Cargando la narrativa visual de portada...
          </p>
        </div>
      ) : bannersFiltrados.length === 0 ? (
        <div
          style={{
            padding: "60px 24px",
            textAlign: "center",
            background: "var(--white)",
            border: "1px dashed var(--line)",
            borderRadius: "4px",
          }}
        >
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "22px", color: "var(--ink)", margin: "0 0 8px 0" }}>
            {banners.length === 0
              ? "Sin diapositivas registradas"
              : "No hay diapositivas en este estado"}
          </h3>
          <p style={{ color: "var(--muted)", fontSize: "13.5px", maxWidth: "460px", margin: "0 auto 20px", lineHeight: "1.5" }}>
            {banners.length === 0
              ? "Comienza añadiendo la primera diapositiva de apertura con fotografía de alta fidelidad, título y llamada a la acción."
              : "Prueba seleccionando otra tarjeta superior o viendo todas las diapositivas."}
          </p>
          {banners.length === 0 ? (
            <button type="button" className="btn btn-gold" onClick={handleAbrirCrear}>
              Crear primera diapositiva
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setFiltroEstado("todas")}
            >
              Ver todas ({totalBanners})
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {bannersFiltrados.map((b) => {
            const realIndex = banners.findIndex((item) => item.id === b.id);
            const esPrimera = realIndex <= 0;
            const esUltima = realIndex >= banners.length - 1;
            const esPromo = ubicacion === "promo_mitad";

            return (
              <div
                key={b.id}
                style={{
                  background: "var(--white)",
                  border: "1px solid var(--line)",
                  borderRadius: "4px",
                  boxShadow: "0 4px 18px rgba(10, 11, 10, 0.04)",
                  overflow: "hidden",
                  display: "grid",
                  gridTemplateColumns: esPromo ? "180px 1fr auto" : "360px 1fr auto",
                  gap: "24px",
                  alignItems: "center",
                  padding: "20px",
                  opacity: b.activo ? 1 : 0.72,
                  transition: "opacity 0.2s ease, box-shadow 0.2s ease",
                }}
              >
                {/* A. Miniatura limpia de portada */}
                <div
                  style={{
                    position: "relative",
                    aspectRatio: esPromo ? "1 / 1" : "21 / 9",
                    borderRadius: "3px",
                    overflow: "hidden",
                    background: "var(--ink)",
                    boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.08)",
                  }}
                >
                  <img
                    src={b.imagen_desktop}
                    alt={b.titulo || "Diapositiva"}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: "center",
                    }}
                  />

                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "linear-gradient(135deg, rgba(5,6,5,0.45) 0%, transparent 45%)",
                    }}
                  />

                  {/* Badge de orden sobre la miniatura */}
                  <div
                    style={{
                      position: "absolute",
                      top: "10px",
                      left: "10px",
                      background: "rgba(5, 6, 5, 0.8)",
                      backdropFilter: "blur(4px)",
                      color: "var(--gold)",
                      padding: "3px 8px",
                      borderRadius: "2px",
                      fontSize: "10px",
                      fontWeight: 600,
                      letterSpacing: "0.1em",
                      border: "1px solid rgba(212, 175, 55, 0.3)",
                    }}
                  >
                    POSICIÓN {String(realIndex + 1).padStart(2, "0")}
                  </div>
                </div>

                {/* B. Detalles de Contenido y Campaña */}
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                    <span
                      style={{
                        display: "inline-block",
                        padding: "3px 9px",
                        borderRadius: "2px",
                        fontSize: "10.5px",
                        fontWeight: 600,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                        background: b.activo ? "rgba(22, 101, 52, 0.12)" : "rgba(100, 100, 100, 0.12)",
                        color: b.activo ? "#166534" : "var(--muted)",
                        border: b.activo ? "1px solid rgba(22, 101, 52, 0.25)" : "1px solid var(--line)",
                      }}
                    >
                      {b.activo ? "En rotación · Portada" : "Pausada · Fuera de rotación"}
                    </span>

                    {b.imagen_mobile && (
                      <span
                        style={{
                          display: "inline-block",
                          padding: "3px 8px",
                          borderRadius: "2px",
                          fontSize: "10px",
                          color: "var(--gold-deep)",
                          background: "rgba(212, 175, 55, 0.1)",
                          border: "1px solid rgba(212, 175, 55, 0.2)",
                        }}
                      >
                        Encuadre móvil adaptado
                      </span>
                    )}
                  </div>

                  {b.subtitulo && (
                    <small
                      style={{
                        color: "var(--gold-deep)",
                        fontSize: "11px",
                        letterSpacing: "0.12em",
                        textTransform: "uppercase",
                        fontWeight: 600,
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      {b.subtitulo}
                    </small>
                  )}

                  <h3
                    style={{
                      margin: "0 0 6px 0",
                      fontFamily: "var(--serif)",
                      fontSize: "20px",
                      color: "var(--ink)",
                      fontWeight: 400,
                    }}
                  >
                    {b.titulo}
                  </h3>

                  {b.descripcion && (
                    <p
                      style={{
                        margin: "0 0 10px 0",
                        color: "var(--muted)",
                        fontSize: "12.5px",
                        lineHeight: "1.5",
                        maxWidth: "600px",
                      }}
                    >
                      {b.descripcion}
                    </p>
                  )}

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                      fontSize: "12px",
                      color: "var(--muted)",
                    }}
                  >
                    <span>
                      <strong>Botón:</strong> {b.texto_boton || "Sin botón"}
                    </span>
                    <span>·</span>
                    <span>
                      <strong>Destino:</strong>{" "}
                      <code
                        style={{
                          background: "var(--ivory)",
                          padding: "2px 6px",
                          borderRadius: "3px",
                          fontSize: "11px",
                          color: "var(--ink)",
                          border: "1px solid var(--line)",
                        }}
                      >
                        {b.enlace_url || "/perfumes"}
                      </code>
                    </span>
                  </div>
                </div>

                {/* C. Controles Editoriales de Acción */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-end",
                    gap: "10px",
                    borderLeft: "1px solid var(--line)",
                    paddingLeft: "20px",
                  }}
                >
                  {/* Selector rápido Activo / Ocultar */}
                  <button
                    type="button"
                    onClick={() => handleAlternarEstado(b)}
                    style={{
                      background: "transparent",
                      border: "1px solid var(--line)",
                      padding: "6px 12px",
                      borderRadius: "3px",
                      fontSize: "11.5px",
                      cursor: "pointer",
                      color: b.activo ? "var(--ink)" : "var(--muted)",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      transition: "border-color 0.15s ease, color 0.15s ease",
                    }}
                    title={b.activo ? "Pausar de la portada" : "Activar en la portada"}
                  >
                    <Icon name="eye" size={13} />
                    {b.activo ? "Pausar" : "Activar"}
                  </button>

                  {/* Botones de Orden */}
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      type="button"
                      onClick={() => handleMoverOrden(realIndex, "arriba")}
                      disabled={esPrimera}
                      style={{
                        background: "var(--ivory)",
                        border: "1px solid var(--line)",
                        width: "32px",
                        height: "30px",
                        borderRadius: "3px",
                        cursor: esPrimera ? "not-allowed" : "pointer",
                        opacity: esPrimera ? 0.35 : 1,
                        fontSize: "12px",
                        color: "var(--ink)",
                      }}
                      title="Mover hacia arriba"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoverOrden(realIndex, "abajo")}
                      disabled={esUltima}
                      style={{
                        background: "var(--ivory)",
                        border: "1px solid var(--line)",
                        width: "32px",
                        height: "30px",
                        borderRadius: "3px",
                        cursor: esUltima ? "not-allowed" : "pointer",
                        opacity: esUltima ? 0.35 : 1,
                        fontSize: "12px",
                        color: "var(--ink)",
                      }}
                      title="Mover hacia abajo"
                    >
                      ▼
                    </button>
                  </div>

                  {/* Botones de Editar y Eliminar */}
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => handleAbrirEditar(b)}
                      style={{
                        padding: "6px 12px",
                        fontSize: "11.5px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Icon name="edit" size={13} />
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => setBannerAEliminar(b)}
                      style={{
                        background: "transparent",
                        border: "1px solid var(--line)",
                        padding: "6px 10px",
                        borderRadius: "3px",
                        cursor: "pointer",
                        color: "#b91c1c",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                      title="Retirar diapositiva"
                      aria-label="Retirar diapositiva"
                    >
                      <Icon name="trash" size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. MODAL EDITORIAL DE CREACIÓN / EDICIÓN */}
      {modalAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 999999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            overflowY: "auto",
          }}
        >
          <button
            type="button"
            aria-label="Cerrar modal de banner"
            disabled={guardando}
            onClick={() => setModalAbierto(false)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(5, 6, 5, 0.78)",
              backdropFilter: "blur(6px)",
              border: "none",
              padding: 0,
              margin: 0,
              cursor: "pointer",
            }}
          />
          <div
            style={{
              position: "relative",
              zIndex: 1,
              width: "min(760px, 100%)",
              maxHeight: "92vh",
              display: "flex",
              flexDirection: "column",
              background: "var(--white)",
              borderRadius: "4px",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.45)",
              overflow: "hidden",
              margin: "auto",
            }}
          >
            {/* Cabecera del modal */}
            <div
              style={{
                padding: "20px 26px",
                background: "var(--ivory)",
                borderBottom: "1px solid var(--line)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <small
                  style={{
                    color: "var(--gold-deep)",
                    letterSpacing: "0.15em",
                    textTransform: "uppercase",
                    fontSize: "10.5px",
                    fontWeight: 600,
                    display: "block",
                  }}
                >
                  Curaduría Visual
                </small>
                <h3
                  style={{
                    margin: "2px 0 0 0",
                    fontFamily: "var(--serif)",
                    fontSize: "22px",
                    color: "var(--ink)",
                    fontWeight: 400,
                  }}
                >
                  {getModalTitle(Boolean(bannerEnEdicion), ubicacion)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                disabled={guardando}
                style={{
                  border: 0,
                  background: "none",
                  cursor: guardando ? "not-allowed" : "pointer",
                  color: "var(--muted)",
                  padding: "6px",
                }}
              >
                <Icon name="close" size={16} />
              </button>
            </div>

            {/* Formulario */}
            <form onSubmit={handleGuardarBanner} style={{ display: "flex", flexDirection: "column", flex: 1, overflowY: "auto" }}>
              <div style={{ padding: "26px", display: "flex", flexDirection: "column", gap: "22px", flex: 1 }}>
                {errorModal && (
                  <div
                    style={{
                      padding: "12px 16px",
                      background: "rgba(185, 28, 28, 0.08)",
                      border: "1px solid rgba(185, 28, 28, 0.25)",
                      borderRadius: "3px",
                      color: "#b91c1c",
                      fontSize: "13px",
                      lineHeight: "1.4",
                    }}
                  >
                    {errorModal}
                  </div>
                )}

                {/* Previsualización en vivo */}
                <BannerLivePreview
                  ubicacion={ubicacion}
                  titulo={titulo}
                  subtitulo={subtitulo}
                  descripcion={descripcion}
                  textoBoton={textoBoton}
                  imagenDesktop={imagenDesktop}
                  imagenMobile={imagenMobile}
                />

                {/* Bloque 1: Textos Editoriales */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  <label style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink)" }}>
                      Subtítulo / Epígrafe
                    </span>
                    <input
                      type="text"
                      value={subtitulo}
                      onChange={(e) => setSubtitulo(e.target.value)}
                      placeholder="Ej. CASAS DE AUTOR Y ALTA PERFUMERÍA EUROPEA"
                      style={{
                        padding: "10px 12px",
                        border: "1px solid var(--line)",
                        borderRadius: "3px",
                        fontSize: "13px",
                        background: "var(--ivory)",
                        color: "var(--ink)",
                      }}
                    />
                  </label>

                  <label style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink)" }}>
                      Título Principal *
                    </span>
                    <input
                      type="text"
                      required
                      value={titulo}
                      onChange={(e) => setTitulo(e.target.value)}
                      placeholder="Ej. El arte de la distinción olfativa"
                      style={{
                        padding: "10px 12px",
                        border: "1px solid var(--line)",
                        borderRadius: "3px",
                        fontSize: "13px",
                        background: "var(--ivory)",
                        color: "var(--ink)",
                      }}
                    />
                  </label>
                </div>

                <label style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <span style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink)" }}>
                    Frase Descriptiva
                  </span>
                  <textarea
                    rows={2}
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    placeholder="Ej. Descubre aromas que trascienden el tiempo y convierten tu esencia en una firma inolvidable."
                    style={{
                      padding: "10px 12px",
                      border: "1px solid var(--line)",
                      borderRadius: "3px",
                      fontSize: "13px",
                      background: "var(--ivory)",
                      color: "var(--ink)",
                      resize: "vertical",
                    }}
                  />
                </label>

                {/* Bloque 2: Llamada a la Acción (Botón y Enlace) */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  <label style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink)" }}>
                      Texto del Botón
                    </span>
                    <input
                      type="text"
                      value={textoBoton}
                      onChange={(e) => setTextoBoton(e.target.value)}
                      placeholder="Ej. Ver Novedades"
                      style={{
                        padding: "10px 12px",
                        border: "1px solid var(--line)",
                        borderRadius: "3px",
                        fontSize: "13px",
                        background: "var(--ivory)",
                        color: "var(--ink)",
                      }}
                    />
                  </label>

                  <label style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink)" }}>
                      Enlace de Destino (URL)
                    </span>
                    <input
                      type="text"
                      value={enlaceUrl}
                      onChange={(e) => setEnlaceUrl(e.target.value)}
                      placeholder="Ej. /perfumes o /contacto"
                      style={{
                        padding: "10px 12px",
                        border: "1px solid var(--line)",
                        borderRadius: "3px",
                        fontSize: "13px",
                        background: "var(--ivory)",
                        color: "var(--ink)",
                      }}
                    />
                  </label>
                </div>

                {/* Bloque 3: Fotografías y Almacenamiento R2 */}
                <div
                  style={{
                    padding: "18px 20px",
                    background: "var(--ivory)",
                    border: "1px solid var(--line)",
                    borderRadius: "4px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 600,
                      letterSpacing: "0.12em",
                      textTransform: "uppercase",
                      color: "var(--gold-deep)",
                      display: "block",
                      marginBottom: "12px",
                    }}
                  >
                    Fotografías del Slide (Cloudflare R2)
                  </span>

                  <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    <BannerImageUploadSlot
                      label={mediaGuide.desktopLabel}
                      hint={mediaGuide.desktopHint}
                      value={imagenDesktop}
                      aspectRatio={ubicacion === "promo_mitad" ? "1 / 1" : "21 / 9"}
                      thumbWidth={ubicacion === "promo_mitad" ? "64px" : "112px"}
                      uploading={subiendoDesktop}
                      onSelectFile={(file) => {
                        void handleSubirArchivo(file, "desktop");
                      }}
                    />

                    {ubicacion === "hero_home" && (
                      <BannerImageUploadSlot
                        label="Fotografía Vertical Móvil (Opcional)"
                        hint={mediaGuide.mobileHint}
                        value={imagenMobile}
                        aspectRatio="3 / 4"
                        thumbWidth="48px"
                        uploading={subiendoMobile}
                        allowRemove
                        onSelectFile={(file) => {
                          void handleSubirArchivo(file, "mobile");
                        }}
                        onRemove={() => setImagenMobile("")}
                      />
                    )}
                  </div>
                </div>

                {/* Bloque 4: Publicación en Portada */}
                <label
                  aria-label="Publicar banner en portada"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    cursor: "pointer",
                    padding: "10px 14px",
                    background: "var(--ivory)",
                    borderRadius: "3px",
                    border: "1px solid var(--line)",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={activo}
                    onChange={(e) => setActivo(e.target.checked)}
                    style={{ width: "16px", height: "16px", accentColor: "var(--gold)", cursor: "pointer" }}
                  />
                  <div>
                    <strong style={{ fontSize: "12.5px", color: "var(--ink)", display: "block" }}>
                      Publicar inmediatamente en el carrusel de portada
                    </strong>
                    <small style={{ color: "var(--muted)", fontSize: "11px" }}>
                      Si se desmarca, se guardará como diapositiva en reserva para ser activada posteriormente.
                    </small>
                  </div>
                </label>
              </div>

              {/* Botones de acción del pie */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  padding: "16px 26px",
                  background: "var(--ivory)",
                  borderTop: "1px solid var(--line)",
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setModalAbierto(false)}
                  disabled={guardando}
                  style={{ background: "transparent", fontSize: "12.5px" }}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn btn-gold"
                  disabled={guardando}
                  style={{
                    fontSize: "12.5px",
                    padding: "9px 20px",
                    minWidth: "150px",
                  }}
                >
                  {guardando ? "Guardando cambios..." : bannerEnEdicion ? "Actualizar diapositiva" : "Crear diapositiva"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MODAL DE CONFIRMACIÓN REUTILIZABLE PARA ELIMINAR */}
      <ConfirmModal
        isOpen={Boolean(bannerAEliminar)}
        onClose={() => !eliminando && setBannerAEliminar(null)}
        onConfirm={handleConfirmarEliminar}
        title="¿Retirar diapositiva del carrusel?"
        subtitle="Visual Merchandising"
        confirmText="Retirar diapositiva"
        cancelText="Cancelar"
        variant="danger"
        isLoading={eliminando}
        message={
          bannerAEliminar ? (
            <div>
              <p style={{ margin: "0 0 12px 0", fontSize: "13.5px", color: "var(--ink)", lineHeight: "1.5" }}>
                ¿Estás seguro de eliminar la diapositiva <strong>"{bannerAEliminar.titulo}"</strong> de la portada?
              </p>
              <div
                style={{
                  padding: "10px 14px",
                  background: "rgba(185, 28, 28, 0.08)",
                  border: "1px solid rgba(185, 28, 28, 0.2)",
                  borderRadius: "4px",
                  fontSize: "12px",
                  color: "#991b1b",
                  lineHeight: "1.5",
                }}
              >
                Esta acción retirará la fotografía y los textos de la página de inicio de forma permanente.
              </div>
            </div>
          ) : null
        }
      />
    </div>
  );
}

