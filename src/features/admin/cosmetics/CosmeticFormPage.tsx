import React, { useState, useEffect, useRef } from "react";
import type { MarcaItem } from "@/types/database";
import {
  COSMETIC_CATEGORIES,
  type CosmeticAdminItem,
  type CosmeticCategory,
  type CosmeticLabel,
  type DatosFormularioCosmetico,
} from "@/types/cosmetic";
import { slugify } from "@/lib/slug";
import { optimizarImagenParaWebP } from "@/lib/imageOptimization";
import { formatDiscount, formatPrice } from "@/lib/formatters";
import Icon from "@/components/ui/Icon";
import { ProductMediaCard } from "../product-form/ProductMediaCard";

interface CosmeticFormProps {
  initialCosmetic: CosmeticAdminItem | null;
  marcasDisponibles: MarcaItem[];
  onBack: () => void;
  onSuccess: (mensaje: string) => void;
  onReloadMetadata?: () => Promise<void>;
}

const DEFAULT_SVG = "/assets/imagenxdefecto.svg";

function normalizarFotoInicial(url?: string): string {
  if (!url || url.includes(DEFAULT_SVG)) return "";
  return url;
}

function obtenerTextoBotonCosmetico(
  guardando: boolean,
  esEdicion: boolean,
  activo: boolean,
): string {
  if (guardando) return "Guardando cambios...";
  if (esEdicion) return "✓ Guardar cambios";
  return activo ? "✓ Publicar cosmético" : "Guardar como borrador";
}

function validarFormularioCosmetico(
  marcaId: number,
  listaMarcas: MarcaItem[],
  nombre: string,
  precioNum: number,
  refNum: number,
): string | null {
  if (!marcaId || !listaMarcas.some((m) => m.id === marcaId)) {
    return "Debes seleccionar una marca o crear una nueva.";
  }
  if (!nombre.trim()) {
    return "El nombre del cosmético es obligatorio.";
  }
  if (!Number.isFinite(precioNum) || precioNum <= 0) {
    return "Ingresa un precio de venta válido mayor a S/ 0.";
  }
  if (refNum > 0 && refNum <= precioNum) {
    return `El precio referencial debe ser mayor al precio de venta (S/ ${precioNum}).`;
  }
  return null;
}

export default function CosmeticFormPage({
  initialCosmetic,
  marcasDisponibles,
  onBack,
  onSuccess,
  onReloadMetadata,
}: Readonly<CosmeticFormProps>) {
  const esEdicion = Boolean(initialCosmetic?.id);
  const inputNombreRef = useRef<HTMLInputElement>(null);

  const [listaMarcas, setListaMarcas] = useState<MarcaItem[]>(marcasDisponibles);
  const [marcaId, setMarcaId] = useState<number>(
    initialCosmetic?.marca_id ||
      (marcasDisponibles.length > 0 ? marcasDisponibles[0].id : 0),
  );

  // Modal rápido de nueva marca (solo cosméticos -> en_perfumes: false)
  const [modalNuevaMarcaAbierto, setModalNuevaMarcaAbierto] = useState(false);
  const [nombreNuevaMarca, setNombreNuevaMarca] = useState("");
  const [guardandoNuevaMarca, setGuardandoNuevaMarca] = useState(false);
  const [errorNuevaMarca, setErrorNuevaMarca] = useState<string | null>(null);

  const [nombre, setNombre] = useState(initialCosmetic?.nombre || "");
  const [slug, setSlug] = useState(
    initialCosmetic?.slug || slugify(initialCosmetic?.nombre || ""),
  );
  const [slugEditado, setSlugEditado] = useState(
    initialCosmetic?.slug || slugify(initialCosmetic?.nombre || ""),
  );
  const [modoEditarSlug, setModoEditarSlug] = useState(false);
  const [slugPersonalizado, setSlugPersonalizado] = useState(
    Boolean(initialCosmetic?.slug),
  );

  const [categoria, setCategoria] = useState<CosmeticCategory>(
    initialCosmetic?.categoria || "Labiales",
  );
  const [precio, setPrecio] = useState<number | "">(
    initialCosmetic?.precio ?? "",
  );
  const [precioReferencia, setPrecioReferencia] = useState<number | "">(
    initialCosmetic?.precio_referencia ?? "",
  );

  const [descripcion, setDescripcion] = useState(
    initialCosmetic?.descripcion || "",
  );
  const [caracteristicas, setCaracteristicas] = useState(
    initialCosmetic?.caracteristicas || "",
  );

  const [etiquetaDestacada, setEtiquetaDestacada] = useState<CosmeticLabel>(
    initialCosmetic?.etiqueta_destacada || "ninguna",
  );
  const [esDestacado, setEsDestacado] = useState(
    initialCosmetic?.es_destacado ?? false,
  );
  const [activo, setActivo] = useState(initialCosmetic?.activo ?? true);

  const [fotoPortada, setFotoPortada] = useState(
    normalizarFotoInicial(initialCosmetic?.imagenes[0]),
  );
  const [fotoCaja, setFotoCaja] = useState(
    normalizarFotoInicial(initialCosmetic?.imagenes[1]),
  );
  const [fotoDetalle, setFotoDetalle] = useState(
    normalizarFotoInicial(initialCosmetic?.imagenes[2]),
  );

  const [guardando, setGuardando] = useState(false);
  const [errorValidacion, setErrorValidacion] = useState("");
  const [mensajeExitoTemporal, setMensajeExitoTemporal] = useState<string | null>(
    null,
  );
  const [subiendoSlot, setSubiendoSlot] = useState<number | null>(null);
  const [errorSubida, setErrorSubida] = useState<string | null>(null);

  useEffect(() => {
    if (marcasDisponibles && marcasDisponibles.length > 0) {
      setListaMarcas(marcasDisponibles);
      if (!marcaId && !esEdicion) {
        setMarcaId(marcasDisponibles[0].id);
      }
    }
  }, [marcasDisponibles, marcaId, esEdicion]);

  useEffect(() => {
    if (!modalNuevaMarcaAbierto) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !guardandoNuevaMarca) {
        setModalNuevaMarcaAbierto(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalNuevaMarcaAbierto, guardandoNuevaMarca]);

  const marcaActual = listaMarcas.find((m) => m.id === marcaId);

  useEffect(() => {
    if (!esEdicion && !slugPersonalizado) {
      const marcaNombre = marcaActual?.nombre || "";
      const generado = slugify([marcaNombre, nombre].filter(Boolean).join("-"));
      setSlug(generado);
      setSlugEditado(generado);
    }
  }, [marcaActual?.nombre, nombre, esEdicion, slugPersonalizado]);

  const handleCrearMarcaRapida = async (e: React.FormEvent) => {
    e.preventDefault();
    const limpio = nombreNuevaMarca.trim();
    if (!limpio) {
      setErrorNuevaMarca("El nombre de la marca es obligatorio.");
      return;
    }

    setGuardandoNuevaMarca(true);
    setErrorNuevaMarca(null);
    try {
      const resp = await fetch("/api/admin/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: limpio,
          tipo_comercial: "disenador",
          en_perfumes: false,
        }),
      });
      const res = await resp.json();
      if (!resp.ok) {
        throw new Error(res.error || "No se pudo registrar la marca.");
      }

      const nuevaItem: MarcaItem = {
        id: res.id,
        nombre: limpio,
        slug: slugify(limpio),
        tipo_comercial: "disenador",
        pais_origen: null,
      };
      setListaMarcas((prev) =>
        prev.some((m) => m.id === nuevaItem.id)
          ? prev
          : [...prev, nuevaItem].sort((a, b) => a.nombre.localeCompare(b.nombre)),
      );
      setMarcaId(res.id);
      setModalNuevaMarcaAbierto(false);
      setNombreNuevaMarca("");

      if (onReloadMetadata) {
        await onReloadMetadata();
      }
    } catch (err: any) {
      setErrorNuevaMarca(err.message || "Error al crear la marca.");
    } finally {
      setGuardandoNuevaMarca(false);
    }
  };

  const manejarSubidaArchivo = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slotNumero: number,
    setter: (url: string) => void,
  ) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    setErrorSubida(null);
    setSubiendoSlot(slotNumero);

    try {
      const archivoOptimizado = await optimizarImagenParaWebP(archivo, {
        maxAncho: 900,
        maxAlto: 1200,
        calidadInicial: 0.85,
        maxBytes: 1024 * 1024,
      });

      const slotNames: Record<number, string> = {
        1: "portada",
        2: "caja",
        3: "detalle",
      };
      const slotNombre = slotNames[slotNumero] || "detalle";
      const formData = new FormData();
      formData.append("file", archivoOptimizado);
      formData.append("carpeta", "cosmeticos");
      const baseNombre = `${marcaActual?.nombre || ""} ${nombre.trim()}`.trim();
      if (baseNombre) {
        formData.append("nombre_producto", baseNombre);
      }
      formData.append("slot", slotNombre);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Error al subir la imagen.");
      }

      setter(data.url);
    } catch (err: any) {
      console.error("Error al subir archivo de cosmético:", err);
      setErrorSubida(
        `Error en foto ${slotNumero}: ${err.message || "No se pudo subir la imagen."}`,
      );
    } finally {
      setSubiendoSlot(null);
      e.target.value = "";
    }
  };

  const manejarEliminarArchivoFisico = async (
    url: string,
    setter: (url: string) => void,
  ) => {
    if (!url) {
      setter("");
      return;
    }

    try {
      if (url.includes("/api/images/")) {
        await fetch("/api/admin/upload", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
      }
    } catch (err) {
      console.warn("No se pudo eliminar el archivo de R2:", err);
    } finally {
      setter("");
    }
  };

  const resetearFormularioParaOtro = () => {
    setNombre("");
    setSlug("");
    setSlugEditado("");
    setSlugPersonalizado(false);
    setPrecio("");
    setPrecioReferencia("");
    setDescripcion("");
    setCaracteristicas("");
    setEtiquetaDestacada("ninguna");
    setEsDestacado(false);
    setFotoPortada("");
    setFotoCaja("");
    setFotoDetalle("");
    setErrorSubida(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => inputNombreRef.current?.focus(), 100);
  };

  const manejarEnvio = async (continuarConOtro = false) => {
    setErrorValidacion("");
    setMensajeExitoTemporal(null);

    const precioNum = Number(precio || 0);
    const refNum = Number(precioReferencia || 0);
    const mensajeError = validarFormularioCosmetico(
      marcaId,
      listaMarcas,
      nombre,
      precioNum,
      refNum,
    );
    if (mensajeError) {
      setErrorValidacion(mensajeError);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const fotos = [fotoPortada, fotoCaja, fotoDetalle]
      .map((u) => u.trim())
      .filter(Boolean);

    const payload: DatosFormularioCosmetico & { id?: number } = {
      ...(esEdicion && initialCosmetic?.id ? { id: initialCosmetic.id } : {}),
      marca_id: marcaId,
      nombre: nombre.trim(),
      slug: slug.trim() || undefined,
      categoria,
      precio: precioNum,
      precio_referencia: refNum > 0 ? refNum : null,
      descripcion: descripcion.trim(),
      caracteristicas: caracteristicas.trim(),
      etiqueta_destacada: etiquetaDestacada,
      activo,
      es_destacado: esDestacado,
      fotos,
    };

    setGuardando(true);
    try {
      const res = await fetch("/api/admin/cosmetics", {
        method: esEdicion ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo guardar el cosmético.");
      }

      const nombreGuardado = nombre.trim();
      if (continuarConOtro && !esEdicion) {
        onSuccess(
          `✓ Cosmético "${nombreGuardado}" guardado. Puedes agregar otro.`,
        );
        setMensajeExitoTemporal(
          `Cosmético "${nombreGuardado}" guardado correctamente. Listo para ingresar el siguiente.`,
        );
        resetearFormularioParaOtro();
      } else {
        onSuccess(
          esEdicion
            ? `✓ Cosmético "${nombreGuardado}" actualizado correctamente.`
            : `✓ Cosmético "${nombreGuardado}" creado exitosamente.`,
        );
        onBack();
      }
    } catch (err: any) {
      setErrorValidacion(err.message || "Error al guardar el cosmético.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setGuardando(false);
    }
  };

  const confirmarSlugEditado = () => {
    const normalizado = slugify(slugEditado);
    if (!normalizado) {
      setSlugEditado(slug);
      setModoEditarSlug(false);
      return;
    }
    setSlug(normalizado);
    setSlugPersonalizado(true);
    setModoEditarSlug(false);
  };

  const descuentoPreview =
    Number(precio) > 0 && Number(precioReferencia) > Number(precio)
      ? formatDiscount(Number(precio), Number(precioReferencia))
      : null;

  const textoBotonGuardar = obtenerTextoBotonCosmetico(
    guardando,
    esEdicion,
    activo,
  );

  return (
    <div className="product-page-container">
      {/* Barra superior */}
      <header className="product-page-header">
        <div className="product-page-header-left">
          <button
            type="button"
            className="btn-back-link"
            onClick={onBack}
            disabled={guardando}
          >
            ← Volver a Cosméticos
          </button>
          <div className="product-page-title-group">
            <span className="product-page-eyebrow">
              {esEdicion ? "Edición de Cosmético" : "Nuevo Cosmético"}
            </span>
            <h1 className="product-page-title">
              {nombre.trim() ||
                (esEdicion ? "Sin título" : "Nuevo cosmético")}
            </h1>
          </div>
        </div>
        <div className="product-page-header-actions">
          {!esEdicion && (
            <button
              type="button"
              className="btn btn-outline-gold"
              onClick={() => manejarEnvio(true)}
              disabled={guardando}
            >
              + Guardar y añadir otro
            </button>
          )}
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => manejarEnvio(false)}
            disabled={guardando}
          >
            {textoBotonGuardar}
          </button>
        </div>
      </header>

      {mensajeExitoTemporal && (
        <div className="product-page-alert-success">
          <Icon name="check" />
          <span>{mensajeExitoTemporal}</span>
          <button
            type="button"
            onClick={() => setMensajeExitoTemporal(null)}
            style={{
              marginLeft: "auto",
              background: "none",
              border: 0,
              cursor: "pointer",
              color: "inherit",
            }}
            aria-label="Cerrar mensaje"
          >
            <Icon name="close" />
          </button>
        </div>
      )}

      {errorValidacion && (
        <div className="product-page-alert-error">
          <Icon name="close" />
          <span>{errorValidacion}</span>
        </div>
      )}

      <div className="product-page-layout">
        <div className="product-page-main">
          {/* Card 1: Información General */}
          <section className="admin-card">
            <div className="admin-card-header">
              <div>
                <span className="card-badge">Identidad</span>
                <h2 className="admin-card-title">Información general</h2>
              </div>
            </div>

            <div className="form-grid">
              <div style={{ marginBottom: "20px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                    minHeight: "22px",
                  }}
                >
                  <label
                    htmlFor="cosmetic-brand-select"
                    style={{
                      marginBottom: 0,
                      fontSize: "11.5px",
                      fontWeight: 600,
                      letterSpacing: ".06em",
                      textTransform: "uppercase",
                      color: "var(--ink)",
                    }}
                  >
                    Marca *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorNuevaMarca(null);
                      setNombreNuevaMarca("");
                      setModalNuevaMarcaAbierto(true);
                    }}
                    style={{
                      border: 0,
                      background: "none",
                      color: "var(--gold-deep)",
                      fontSize: "11.5px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: 0,
                    }}
                    title="Registrar una nueva marca exclusiva para cosméticos"
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "16px",
                        height: "16px",
                        borderRadius: "50%",
                        background: "rgba(180, 142, 84, 0.15)",
                        color: "var(--gold-deep)",
                        fontSize: "12px",
                        fontWeight: 700,
                        lineHeight: 1,
                      }}
                    >
                      +
                    </span>
                    <span>Nueva marca</span>
                  </button>
                </div>
                <select
                  id="cosmetic-brand-select"
                  value={marcaId || ""}
                  onChange={(e) => setMarcaId(Number(e.target.value))}
                >
                  <option value="">
                    {listaMarcas.length > 0
                      ? "-- Selecciona una marca --"
                      : "-- Crea una marca con + Nueva marca --"}
                  </option>
                  {listaMarcas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                    minHeight: "22px",
                  }}
                >
                  <label
                    htmlFor="cosmetic-category-select"
                    style={{
                      marginBottom: 0,
                      fontSize: "11.5px",
                      fontWeight: 600,
                      letterSpacing: ".06em",
                      textTransform: "uppercase",
                      color: "var(--ink)",
                    }}
                  >
                    Tipo de producto *
                  </label>
                </div>
                <select
                  id="cosmetic-category-select"
                  value={categoria}
                  onChange={(e) =>
                    setCategoria(e.target.value as CosmeticCategory)
                  }
                >
                  {COSMETIC_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="full-field">
                <label>
                  <span>Nombre del producto *</span>
                  <input
                    ref={inputNombreRef}
                    placeholder="Ej. Backstage Rosy Glow Stick 012"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                  />
                </label>

                <div className="permalink-box">
                  <div className="permalink-url-wrapper">
                    <span>Enlace permanente:&nbsp;</span>
                    <code>
                      {"https://maison.pe/cosmeticos/"}
                      <strong>{slug || "nuevo-cosmetico"}</strong>
                    </code>
                  </div>

                  <div className="permalink-actions">
                    {!modoEditarSlug && (
                      <>
                        <button
                          type="button"
                          className="permalink-btn"
                          onClick={() => {
                            setSlugEditado(slug);
                            setModoEditarSlug(true);
                          }}
                        >
                          Editar URL
                        </button>
                        {esEdicion && slug && (
                          <a
                            href={`/cosmeticos/${slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="permalink-link"
                          >
                            Ver en tienda ↗
                          </a>
                        )}
                      </>
                    )}
                  </div>

                  {modoEditarSlug && (
                    <div className="permalink-edit-row">
                      <input
                        type="text"
                        value={slugEditado}
                        onChange={(e) => setSlugEditado(e.target.value)}
                        placeholder="nuevo-slug"
                      />
                      <button
                        type="button"
                        className="permalink-btn-confirm"
                        onClick={confirmarSlugEditado}
                      >
                        Aplicar
                      </button>
                      <button
                        type="button"
                        className="permalink-btn-cancel"
                        onClick={() => {
                          setSlugEditado(slug);
                          setModoEditarSlug(false);
                        }}
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Card 2: Precio */}
          <section className="admin-card">
            <div className="admin-card-header">
              <div>
                <span className="card-badge">Precio</span>
                <h2 className="admin-card-title">Valor de venta</h2>
              </div>
              {descuentoPreview && (
                <span
                  className="card-badge"
                  style={{ background: "#111", color: "#fff" }}
                >
                  Descuento {descuentoPreview}
                </span>
              )}
            </div>

            <div className="form-grid">
              <label>
                <span>Precio de venta (S/) *</span>
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  placeholder="Ej. 195"
                  value={precio}
                  onChange={(e) =>
                    setPrecio(
                      e.target.value === "" ? "" : Number(e.target.value),
                    )
                  }
                />
              </label>

              <label>
                <span>Precio referencial / tachado (S/) — Opcional</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="Ej. 230"
                  value={precioReferencia}
                  onChange={(e) =>
                    setPrecioReferencia(
                      e.target.value === "" ? "" : Number(e.target.value),
                    )
                  }
                />
              </label>
            </div>
          </section>

          {/* Card 3: Descripción y Características */}
          <section className="admin-card">
            <div className="admin-card-header">
              <div>
                <span className="card-badge">Contenido de ficha</span>
                <h2 className="admin-card-title">
                  Descripción y Características
                </h2>
              </div>
              <span className="admin-card-subtitle">
                Se mostrarán en la fila editorial de la página del cosmético.
              </span>
            </div>

            <div className="form-grid">
              <label className="full-field">
                <span>01 · Descripción</span>
                <textarea
                  rows={4}
                  placeholder="Describe el producto, su efecto en la piel o labios y por qué destaca..."
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                />
              </label>

              <label className="full-field">
                <span>02 · Características</span>
                <textarea
                  rows={4}
                  placeholder="Ej. Tono 012 Rosewood · Acabado luminoso · Contenido neto 4.5 g · Larga duración"
                  value={caracteristicas}
                  onChange={(e) => setCaracteristicas(e.target.value)}
                />
              </label>
            </div>
          </section>

          {/* Card 4: Galería */}
          <ProductMediaCard
            fotoPortada={fotoPortada}
            setFotoPortada={setFotoPortada}
            fotoCaja={fotoCaja}
            setFotoCaja={setFotoCaja}
            fotoDetalle={fotoDetalle}
            setFotoDetalle={setFotoDetalle}
            subiendoSlot={subiendoSlot}
            errorSubida={errorSubida}
            manejarSubidaArchivo={manejarSubidaArchivo}
            onEliminarArchivo={manejarEliminarArchivoFisico}
          />
        </div>

        {/* Sidebar */}
        <aside className="product-page-sidebar">
          <section className="admin-card sidebar-sticky-card">
            <h3 className="sidebar-card-title">Estado de Publicación</h3>

            <div
              className="sidebar-toggles"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                marginBottom: "18px",
              }}
            >
              <label
                htmlFor="cosmetic-activo-toggle"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  cursor: "pointer",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid var(--border, #e7e2d8)",
                  background: activo ? "rgba(215, 173, 87, 0.06)" : "transparent",
                }}
              >
                <div>
                  <strong
                    style={{ display: "block", fontSize: "13px", color: "var(--ink)" }}
                  >
                    {activo ? "Visible en catálogo" : "Borrador (Oculto)"}
                  </strong>
                  <small style={{ color: "var(--muted)", fontSize: "11px" }}>
                    {activo
                      ? "Publicado en /cosmeticos."
                      : "Oculto para clientes."}
                  </small>
                </div>
                <span className="toggle-switch" style={{ flexShrink: 0 }}>
                  <input
                    id="cosmetic-activo-toggle"
                    type="checkbox"
                    checked={activo}
                    onChange={(e) => setActivo(e.target.checked)}
                  />
                  <span className="toggle-slider" />
                </span>
              </label>

              <label
                htmlFor="cosmetic-destacado-toggle"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  cursor: "pointer",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid var(--border, #e7e2d8)",
                  background: esDestacado
                    ? "rgba(215, 173, 87, 0.06)"
                    : "transparent",
                }}
              >
                <div>
                  <strong
                    style={{ display: "block", fontSize: "13px", color: "var(--ink)" }}
                  >
                    Selección Destacada
                  </strong>
                  <small style={{ color: "var(--muted)", fontSize: "11px" }}>
                    Priorizar en la colección de cosméticos.
                  </small>
                </div>
                <span className="toggle-switch" style={{ flexShrink: 0 }}>
                  <input
                    id="cosmetic-destacado-toggle"
                    type="checkbox"
                    checked={esDestacado}
                    onChange={(e) => setEsDestacado(e.target.checked)}
                  />
                  <span className="toggle-slider" />
                </span>
              </label>
            </div>

            <div className="form-grid" style={{ marginBottom: "18px" }}>
              <label className="full-field">
                <span>Etiqueta destacada</span>
                <select
                  value={etiquetaDestacada}
                  onChange={(e) =>
                    setEtiquetaDestacada(e.target.value as CosmeticLabel)
                  }
                >
                  <option value="ninguna">Sin etiqueta</option>
                  <option value="nuevo">Nuevo ingreso</option>
                  <option value="mas_vendido">Más vendido</option>
                  <option value="edicion_limitada">Edición limitada</option>
                </select>
              </label>
            </div>

            <div className="sidebar-actions-btn-group">
              <button
                type="button"
                className="btn btn-gold"
                style={{ width: "100%", justifyContent: "center", padding: "14px" }}
                onClick={() => manejarEnvio(false)}
                disabled={guardando}
              >
                {textoBotonGuardar}
              </button>
              {!esEdicion && (
                <button
                  type="button"
                  className="btn btn-outline-gold"
                  style={{
                    width: "100%",
                    justifyContent: "center",
                    padding: "12px",
                    marginTop: "8px",
                  }}
                  onClick={() => manejarEnvio(true)}
                  disabled={guardando}
                >
                  + Guardar y añadir otro
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost"
                style={{ width: "100%", justifyContent: "center", marginTop: "6px" }}
                onClick={onBack}
                disabled={guardando}
              >
                Descartar cambios
              </button>
            </div>
          </section>

          {/* Vista previa rápida */}
          <section className="admin-card">
            <h3 className="sidebar-card-title">Resumen de Ficha</h3>
            <div className="product-quick-summary">
              <div className="summary-thumb">
                {fotoPortada ? (
                  <img src={fotoPortada} alt={nombre || "Cosmético"} />
                ) : (
                  <div className="thumb-placeholder">Sin imagen</div>
                )}
              </div>
              <div className="summary-info">
                <span className="summary-brand">
                  {marcaActual?.nombre || "Marca"}
                </span>
                <strong className="summary-name">
                  {nombre || "Nombre del cosmético"}
                </strong>
                <span className="summary-price">
                  {Number(precio) > 0
                    ? formatPrice(Number(precio))
                    : "Precio no definido"}
                </span>
                <span className="summary-line-badge">{categoria}</span>
              </div>
            </div>

            {esEdicion && slug && (
              <a
                href={`/cosmeticos/${slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-view-live"
              >
                Ver ficha en la tienda pública ↗
              </a>
            )}
          </section>
        </aside>
      </div>

      {/* Modal rápido: Nueva marca para cosméticos */}
      {modalNuevaMarcaAbierto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(18, 22, 17, 0.55)",
            backdropFilter: "blur(3px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-cosmetic-brand-title"
            style={{
              background: "var(--white)",
              border: "1px solid var(--line)",
              borderRadius: "6px",
              width: "100%",
              maxWidth: "430px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "18px 22px",
                borderBottom: "1px solid var(--line)",
                background: "var(--ivory)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    color: "var(--gold-deep)",
                    display: "block",
                  }}
                >
                  Cosméticos
                </span>
                <h3
                  id="modal-cosmetic-brand-title"
                  style={{
                    fontFamily: "var(--serif)",
                    fontSize: "20px",
                    fontWeight: 600,
                    color: "var(--ink)",
                    margin: 0,
                  }}
                >
                  Registrar Nueva Marca
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalNuevaMarcaAbierto(false)}
                disabled={guardandoNuevaMarca}
                style={{
                  border: 0,
                  background: "none",
                  fontSize: "20px",
                  color: "var(--muted)",
                  cursor: "pointer",
                  padding: "4px 8px",
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCrearMarcaRapida} style={{ padding: "20px 22px" }}>
              {errorNuevaMarca && (
                <div
                  style={{
                    padding: "10px 14px",
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    color: "#b91c1c",
                    fontSize: "12px",
                    borderRadius: "4px",
                    marginBottom: "16px",
                  }}
                >
                  {errorNuevaMarca}
                </div>
              )}

              <div style={{ marginBottom: "14px" }}>
                <label
                  htmlFor="input-nombre-nueva-marca-cosmetico"
                  style={{
                    display: "block",
                    fontSize: "11.5px",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: ".06em",
                    color: "var(--ink)",
                    marginBottom: "6px",
                  }}
                >
                  Nombre de la marca *
                </label>
                <input
                  id="input-nombre-nueva-marca-cosmetico"
                  type="text"
                  required
                  autoFocus
                  placeholder="Ej. Maybelline, L.A. Girl, Beauty Creations"
                  value={nombreNuevaMarca}
                  onChange={(e) => setNombreNuevaMarca(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    fontSize: "13.5px",
                    border: "1px solid var(--line)",
                    borderRadius: "4px",
                    background: "var(--white)",
                    outline: "none",
                  }}
                />
                <small
                  style={{
                    display: "block",
                    marginTop: "6px",
                    fontSize: "11.5px",
                    color: "var(--muted)",
                  }}
                >
                  Si la marca ya existe (como Dior o Chanel), búscala en la lista desplegable.
                </small>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  borderTop: "1px solid var(--line)",
                  paddingTop: "16px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalNuevaMarcaAbierto(false)}
                  disabled={guardandoNuevaMarca}
                  style={{
                    padding: "8px 16px",
                    background: "transparent",
                    border: "1px solid var(--line)",
                    borderRadius: "4px",
                    fontSize: "12.5px",
                    cursor: "pointer",
                    color: "var(--charcoal)",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoNuevaMarca}
                  style={{
                    padding: "8px 18px",
                    background: "var(--gold)",
                    border: "1px solid var(--gold)",
                    borderRadius: "4px",
                    fontSize: "12.5px",
                    fontWeight: 600,
                    cursor: "pointer",
                    color: "#fff",
                  }}
                >
                  {guardandoNuevaMarca ? "Guardando..." : "Registrar marca"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
