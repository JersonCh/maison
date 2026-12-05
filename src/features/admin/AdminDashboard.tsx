import { useState, useEffect, useCallback } from "react";
import type {
  ProductoAdminItem,
  MarcaItem,
  MarcaAdminItem,
  FamiliaOlfativaItem,
} from "@/types/database";
import type { CosmeticAdminItem } from "@/types/cosmetic";
import type { AdminUserProfile } from "@/lib/adminAuth";
import Icon from "@/components/ui/Icon";
import { obtenerPrecioMinimoFrasco } from "@/lib/frascos";
import ProductTable from "./ProductTable";
import ProductFormPage from "./ProductFormPage";
import CosmeticsTable from "./cosmetics/CosmeticsTable";
import CosmeticFormPage from "./cosmetics/CosmeticFormPage";
import CsvImportModal from "./CsvImportModal";
import BrandsManagementPage from "./BrandsManagementPage";
import BannersManagementPage from "./BannersManagementPage";
import CommercialSettingsPage from "./CommercialSettingsPage";
import ConfirmModal from "@/components/ui/ConfirmModal";

interface Props {
  initialProducts?: any[];
  adminUser?: AdminUserProfile;
}

export default function AdminDashboard({ adminUser }: Readonly<Props>) {
  const perfilUsuario: AdminUserProfile = adminUser ?? {
    initials: "AD",
    name: "Administrador",
    subtitle: "Maison des Parfums",
  };
  const [logged, setLogged] = useState(true);
  const [section, setSection] = useState("dashboard");
  const [cargando, setCargando] = useState(false);

  // Datos en vivo desde la base de datos
  const [productos, setProductos] = useState<ProductoAdminItem[]>([]);
  const [marcas, setMarcas] = useState<MarcaItem[]>([]);
  const [marcasCosmeticos, setMarcasCosmeticos] = useState<MarcaItem[]>([]);
  const [marcasAdmin, setMarcasAdmin] = useState<MarcaAdminItem[]>([]);
  const [familias, setFamilias] = useState<FamiliaOlfativaItem[]>([]);

  // Estados de vista de producto (Página dedicada - Opción A)
  const [vistaProducto, setVistaProducto] = useState<"tabla" | "formulario">("tabla");
  const [productoEnEdicion, setProductoEnEdicion] = useState<ProductoAdminItem | null>(null);

  // Estados de vista de cosméticos (módulo independiente)
  const [cosmeticos, setCosmeticos] = useState<CosmeticAdminItem[]>([]);
  const [vistaCosmetico, setVistaCosmetico] = useState<"tabla" | "formulario">("tabla");
  const [cosmeticoEnEdicion, setCosmeticoEnEdicion] = useState<CosmeticAdminItem | null>(null);
  const [cosmeticoAEliminar, setCosmeticoAEliminar] = useState<{ id: number; nombre: string } | null>(null);
  const [eliminandoCosmetico, setEliminandoCosmetico] = useState(false);

  // Modal de importación masiva CSV
  const [mostrarModalCsv, setMostrarModalCsv] = useState(false);

  // Modal de confirmación para eliminar fragancia
  const [productoAEliminar, setProductoAEliminar] = useState<{ id: number; nombre: string } | null>(null);
  const [eliminandoProducto, setEliminandoProducto] = useState(false);

  // Notificación tipo toast
  const [toastMensaje, setToastMensaje] = useState("");

  const mostrarToast = (mensaje: string) => {
    setToastMensaje(mensaje);
    window.setTimeout(() => setToastMensaje(""), 3500);
  };

  // Cargar marcas completas y segmentar las disponibles para perfumería vs cosméticos
  const cargarMarcas = useCallback(async () => {
    try {
      const resp = await fetch("/api/admin/brands");
      if (resp.ok) {
        const datos = await resp.json();
        if (datos.marcas) {
          setMarcasAdmin(datos.marcas);
          setMarcas(
            datos.marcas.filter((m: MarcaAdminItem) => m.en_perfumes !== false),
          );
          setMarcasCosmeticos(datos.marcas);
        }
      }
    } catch (error) {
      console.error("Error al cargar marcas:", error);
    }
  }, []);

  // Cargar metadatos secundarios (familias olfativas y marcas)
  const cargarMetadatos = useCallback(async () => {
    try {
      const resp = await fetch("/api/admin/metadata");
      if (resp.ok) {
        const datos = await resp.json();
        if (datos.familias) setFamilias(datos.familias);
        if (datos.marcas) {
          setMarcas(datos.marcas);
        }
        if (datos.marcasCosmeticos) {
          setMarcasCosmeticos(datos.marcasCosmeticos);
        } else if (datos.marcas) {
          setMarcasCosmeticos(datos.marcas);
        }
      }
    } catch (error) {
      console.error("Error al cargar metadatos:", error);
    }
  }, []);

  // Cargar lista completa de productos
  const cargarProductos = useCallback(async () => {
    setCargando(true);
    try {
      const resp = await fetch("/api/admin/products");
      if (resp.ok) {
        const lista = await resp.json();
        setProductos(lista);
      }
    } catch (error) {
      console.error("Error al cargar productos:", error);
    } finally {
      setCargando(false);
    }
  }, []);

  // Cargar lista completa de cosméticos
  const cargarCosmeticos = useCallback(async () => {
    try {
      const resp = await fetch("/api/admin/cosmetics");
      if (resp.ok) {
        const lista = await resp.json();
        setCosmeticos(lista);
      }
    } catch (error) {
      console.error("Error al cargar cosméticos:", error);
    }
  }, []);

  useEffect(() => {
    if (logged) {
      cargarMarcas();
      cargarMetadatos();
      cargarProductos();
      cargarCosmeticos();
    }
  }, [logged, cargarMarcas, cargarMetadatos, cargarProductos, cargarCosmeticos]);

  // Recarga reactiva de productos cada vez que el usuario ingresa a la sección de catálogo
  useEffect(() => {
    if (logged && section === "products" && vistaProducto === "tabla") {
      cargarProductos();
    }
  }, [section, vistaProducto, logged, cargarProductos]);

  // Recarga reactiva de cosméticos al entrar a la sección
  useEffect(() => {
    if (logged && section === "cosmetics" && vistaCosmetico === "tabla") {
      cargarCosmeticos();
    }
  }, [section, vistaCosmetico, logged, cargarCosmeticos]);

  // Recarga reactiva de marcas cada vez que el usuario ingresa a Casas de Perfumería
  useEffect(() => {
    if (logged && section === "brands") {
      void cargarMarcas();
    }
  }, [section, logged, cargarMarcas]);

  // Manejadores de acciones del CRUD
  const manejarAbrirCreacion = () => {
    setProductoEnEdicion(null);
    setVistaProducto("formulario");
  };

  const manejarAbrirEdicion = (producto: ProductoAdminItem) => {
    setProductoEnEdicion(producto);
    setVistaProducto("formulario");
  };

  const manejarAlternarVisibilidad = async (id: number, actualActivo: boolean) => {
    try {
      const nuevoEstado = !actualActivo;
      const resp = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, activo: nuevoEstado }),
      });

      if (resp.ok) {
        setProductos((prev) =>
          prev.map((item) => (item.id === id ? { ...item, activo: nuevoEstado } : item)),
        );
        mostrarToast(
          nuevoEstado
            ? "✓ Fragancia activada en el catálogo."
            : "✓ Fragancia cambiada a borrador (inactiva).",
        );
      } else {
        mostrarToast("⚠ No se pudo actualizar el estado de la fragancia.");
      }
    } catch (error) {
      mostrarToast("⚠ Error de conexión al actualizar estado.");
    }
  };

  const solicitarEliminarProducto = (id: number, nombre: string) => {
    setProductoAEliminar({ id, nombre });
  };

  const ejecutarEliminarProducto = async () => {
    if (!productoAEliminar) return;

    setEliminandoProducto(true);
    try {
      const resp = await fetch(`/api/admin/products?id=${productoAEliminar.id}`, {
        method: "DELETE",
      });

      const resultado = await resp.json();

      if (resp.ok) {
        setProductos((prev) => prev.filter((p) => p.id !== productoAEliminar.id));
        mostrarToast(`✓ ${resultado.mensaje || "Fragancia eliminada correctamente."}`);
        setProductoAEliminar(null);
      } else {
        mostrarToast(`⚠ ${resultado.error || "Error al eliminar la fragancia."}`);
      }
    } catch (error) {
      mostrarToast("⚠ Error de comunicación con el servidor.");
    } finally {
      setEliminandoProducto(false);
    }
  };

  // Manejadores de acciones CRUD de Cosméticos
  const manejarAbrirCreacionCosmetico = () => {
    setCosmeticoEnEdicion(null);
    setVistaCosmetico("formulario");
  };

  const manejarAbrirEdicionCosmetico = (cosmetico: CosmeticAdminItem) => {
    setCosmeticoEnEdicion(cosmetico);
    setVistaCosmetico("formulario");
  };

  const manejarAlternarVisibilidadCosmetico = async (
    id: number,
    actualActivo: boolean,
  ) => {
    try {
      const nuevoEstado = !actualActivo;
      const resp = await fetch("/api/admin/cosmetics", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, activo: nuevoEstado }),
      });

      if (resp.ok) {
        setCosmeticos((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, activo: nuevoEstado } : item,
          ),
        );
        mostrarToast(
          nuevoEstado
            ? "✓ Cosmético activado en el catálogo."
            : "✓ Cosmético cambiado a borrador.",
        );
      } else {
        mostrarToast("⚠ No se pudo actualizar el estado del cosmético.");
      }
    } catch {
      mostrarToast("⚠ Error de conexión al actualizar estado.");
    }
  };

  const solicitarEliminarCosmetico = (id: number, nombre: string) => {
    setCosmeticoAEliminar({ id, nombre });
  };

  const ejecutarEliminarCosmetico = async () => {
    if (!cosmeticoAEliminar) return;

    setEliminandoCosmetico(true);
    try {
      const resp = await fetch(`/api/admin/cosmetics?id=${cosmeticoAEliminar.id}`, {
        method: "DELETE",
      });

      const resultado = await resp.json();

      if (resp.ok) {
        setCosmeticos((prev) => prev.filter((c) => c.id !== cosmeticoAEliminar.id));
        mostrarToast(
          `✓ ${resultado.mensaje || "Cosmético eliminado correctamente."}`,
        );
        setCosmeticoAEliminar(null);
      } else {
        mostrarToast(`⚠ ${resultado.error || "Error al eliminar el cosmético."}`);
      }
    } catch {
      mostrarToast("⚠ Error de comunicación con el servidor.");
    } finally {
      setEliminandoCosmetico(false);
    }
  };

  // Pantalla de acceso / login
  if (!logged) {
    return (
      <main className="admin-login">
        <div className="login-brand">
          <img src="/assets/brand/logo-no-fondo300.png" alt="Maison des Parfums" />
          <p>Gestión de la tienda</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setLogged(true);
          }}
        >
          <span>Acceso administrativo</span>
          <h1>Bienvenido</h1>
          <p>Ingresa al panel de administración de Maison des Parfums.</p>
          <label>
            <span>Correo</span>
            <input type="email" defaultValue="admin@maison.pe" />
          </label>
          <label>
            <span>Contraseña</span>
            <input type="password" defaultValue="demo1234" />
          </label>
          <button type="submit" className="btn btn-gold full">
            Ingresar al panel
          </button>
          <small>Credenciales administrativas oficiales</small>
          <a
            href="/"
            style={{
              color: "var(--champagne)",
              textAlign: "center",
              textDecoration: "none",
            }}
          >
            ← Volver a la tienda
          </a>
        </form>
      </main>
    );
  }

  const menu = [
    ["dashboard", "Inicio"],
    ["products", "Productos y Catálogo"],
    ["cosmetics", "Cosméticos"],
    ["brands", "Marcas y Casas"],
    ["banners", "Banners y Carruseles"],
    ["settings", "Configuración Comercial"],
  ];

  return (
    <main className="admin-shell">
      {/* BARRA LATERAL */}
      <aside className="admin-sidebar">
        <img src="/assets/brand/logo-no-fondo300.png" alt="Maison des Parfums" />
        <span>Panel Administrativo</span>
        <nav>
          {menu.map((item) => (
            <button
              className={section === item[0] ? "active" : ""}
              key={item[0]}
              onClick={() => {
                setSection(item[0]);
                setVistaProducto("tabla");
                setVistaCosmetico("tabla");
              }}
              type="button"
            >
              <i />
              {item[1]}
            </button>
          ))}
        </nav>
        <a href="/" className="exit-admin" style={{ textDecoration: "none" }}>
          <Icon name="arrow" /> Ver tienda
        </a>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <section className="admin-content">
        {!(
          (section === "products" && vistaProducto === "formulario") ||
          (section === "cosmetics" && vistaCosmetico === "formulario")
        ) && (
          <header>
            <div>
              <p>Maison des Parfums · Panel de Control</p>
              <h1>{menu.find((item) => item[0] === section)?.[1]}</h1>
            </div>
            <div className="admin-user">
              <span>{perfilUsuario.initials}</span>
              <p>
                {perfilUsuario.name}
                <small>{perfilUsuario.subtitle}</small>
              </p>
            </div>
          </header>
        )}

        {/* 1. SECCIÓN DASHBOARD */}
        {section === "dashboard" && (
          <>
            <div className="stat-grid">
              <Stat
                label="Total perfumes"
                value={productos.length}
                note={`${productos.filter((p) => p.activo).length} activos`}
              />
              <Stat label="Casas de Perfumería" value={marcas.length} note="Marcas registradas" />
              <Stat
                label="Con Decants"
                value={
                  productos.filter(
                    (p) =>
                      p.tiene_decants ||
                      p.precio_decant_3ml ||
                      p.precio_decant_5ml ||
                      p.precio_decant_10ml,
                  ).length
                }
                note="Muestras disponibles"
              />
              <Stat
                label="Destacados en Home"
                value={productos.filter((p) => p.es_destacado).length}
                note="Selección destacada"
              />
            </div>

            <div className="admin-panels">
              <article>
                <div className="panel-head">
                  <h2>Últimas fragancias añadidas</h2>
                  <button onClick={() => setSection("products")} type="button">
                    Ver catálogo completo
                  </button>
                </div>
                {productos.slice(0, 5).map((p) => (
                  <div className="mini-product" key={p.id}>
                    <img
                      src={p.imagenes[0] || "/assets/imagenxdefecto.svg"}
                      alt={p.nombre}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/assets/imagenxdefecto.svg";
                      }}
                    />
                    <span>
                      <b>{p.nombre}</b>
                      <small>{p.marca}</small>
                    </span>
                    <strong>S/ {obtenerPrecioMinimoFrasco(p).toLocaleString("es-PE")}</strong>
                    <i className={p.activo ? "on" : ""}>
                      {p.activo ? "Activo" : "Borrador"}
                    </i>
                  </div>
                ))}
              </article>

              <article className="stock-panel">
                <div className="panel-head">
                  <h2>Resumen de Catálogo</h2>
                </div>
                <div className="stock-visual">
                  <span>{productos.length}</span>
                  <small>perfumes</small>
                </div>
                <p>
                  <i />
                  Perfumes publicados:{" "}
                  <strong>{productos.filter((p) => p.activo).length}</strong>
                </p>
                <p>
                  <i />
                  Borradores / Inactivos:{" "}
                  <strong>{productos.filter((p) => !p.activo).length}</strong>
                </p>
                <p>
                  <i />
                  Cosméticos publicados:{" "}
                  <strong>{cosmeticos.filter((c) => c.activo).length}</strong>
                </p>
              </article>
            </div>
          </>
        )}

        {/* 2. SECCIÓN PRODUCTOS / CATÁLOGO (CRUD COMPLETO CON PÁGINA DEDICADA) */}
        {section === "products" && (
          vistaProducto === "formulario" ? (
            <ProductFormPage
              key={productoEnEdicion?.id ?? "nuevo"}
              initialProduct={productoEnEdicion}
              marcasDisponibles={marcas}
              familiasDisponibles={familias}
              onBack={() => {
                setVistaProducto("tabla");
                setProductoEnEdicion(null);
              }}
              onSuccess={(mensaje) => {
                mostrarToast(mensaje);
                cargarProductos();
              }}
              onReloadMetadata={async () => {
                await Promise.all([cargarMarcas(), cargarMetadatos()]);
              }}
              onOpenImportCsv={() => setMostrarModalCsv(true)}
              onNavigateToBrands={() => {
                // Inactivo temporalmente a solicitud
              }}
            />
          ) : (
            <ProductTable
              products={productos}
              onEdit={manejarAbrirEdicion}
              onToggleActive={manejarAlternarVisibilidad}
              onDelete={solicitarEliminarProducto}
              onAddNew={manejarAbrirCreacion}
              onOpenImportCsv={() => setMostrarModalCsv(true)}
            />
          )
        )}

        {/* 2B. SECCIÓN COSMÉTICOS */}
        {section === "cosmetics" && (
          vistaCosmetico === "formulario" ? (
            <CosmeticFormPage
              key={cosmeticoEnEdicion?.id ?? "nuevo-cosmetico"}
              initialCosmetic={cosmeticoEnEdicion}
              marcasDisponibles={
                marcasCosmeticos.length > 0 ? marcasCosmeticos : marcas
              }
              onBack={() => {
                setVistaCosmetico("tabla");
                setCosmeticoEnEdicion(null);
              }}
              onSuccess={(mensaje) => {
                mostrarToast(mensaje);
                cargarCosmeticos();
              }}
              onReloadMetadata={cargarMetadatos}
            />
          ) : (
            <CosmeticsTable
              cosmetics={cosmeticos}
              onEdit={manejarAbrirEdicionCosmetico}
              onToggleActive={manejarAlternarVisibilidadCosmetico}
              onDelete={solicitarEliminarCosmetico}
              onAddNew={manejarAbrirCreacionCosmetico}
            />
          )
        )}

        {/* 3. SECCIÓN MARCAS Y CASAS */}
        {section === "brands" && (
          <BrandsManagementPage
            marcas={marcasAdmin}
            onRecargarMarcas={async () => {
              await Promise.all([
                cargarMarcas(),
                cargarMetadatos(),
                cargarProductos(),
                cargarCosmeticos(),
              ]);
            }}
            onMostrarToast={mostrarToast}
          />
        )}

        {/* 4. SECCIÓN BANNERS */}
        {section === "banners" && (
          <BannersManagementPage onMostrarToast={mostrarToast} />
        )}

        {/* 5. SECCIÓN CONFIGURACIÓN COMERCIAL */}
        {section === "settings" && <CommercialSettingsPage />}
      </section>

      {/* MODAL DE IMPORTACIÓN MASIVA CSV */}
      <CsvImportModal
        marcas={marcas}
        productos={productos}
        isOpen={mostrarModalCsv}
        onClose={() => setMostrarModalCsv(false)}
        onSuccess={(mensaje) => {
          mostrarToast(mensaje);
          cargarProductos();
          cargarMetadatos();
        }}
      />

      {/* MODAL REUTILIZABLE DE CONFIRMACIÓN (ELIMINAR FRAGANCIA) */}
      <ConfirmModal
        isOpen={Boolean(productoAEliminar)}
        onClose={() => !eliminandoProducto && setProductoAEliminar(null)}
        onConfirm={ejecutarEliminarProducto}
        title="¿Eliminar fragancia definitivamente?"
        subtitle="Gestión de Catálogo"
        confirmText="Eliminar fragancia"
        cancelText="Cancelar"
        variant="danger"
        isLoading={eliminandoProducto}
        message={
          productoAEliminar ? (
            <div>
              <p
                style={{
                  margin: "0 0 14px 0",
                  fontSize: "14px",
                  color: "var(--ink)",
                  lineHeight: "1.5",
                }}
              >
                ¿Estás seguro de retirar <strong>"{productoAEliminar.nombre}"</strong> del catálogo oficial?
              </p>
              <div
                style={{
                  padding: "12px 14px",
                  background: "rgba(185, 28, 28, 0.08)",
                  border: "1px solid rgba(185, 28, 28, 0.22)",
                  borderRadius: "4px",
                  fontSize: "12px",
                  color: "#991b1b",
                  lineHeight: "1.5",
                }}
              >
                Esta acción eliminará el perfume, sus presentaciones y sus opciones de decants de forma permanente.
              </div>
            </div>
          ) : null
        }
      />

      {/* MODAL REUTILIZABLE DE CONFIRMACIÓN (ELIMINAR COSMÉTICO) */}
      <ConfirmModal
        isOpen={Boolean(cosmeticoAEliminar)}
        onClose={() => !eliminandoCosmetico && setCosmeticoAEliminar(null)}
        onConfirm={ejecutarEliminarCosmetico}
        title="¿Eliminar cosmético definitivamente?"
        subtitle="Gestión de Cosméticos"
        confirmText="Eliminar cosmético"
        cancelText="Cancelar"
        variant="danger"
        isLoading={eliminandoCosmetico}
        message={
          cosmeticoAEliminar ? (
            <div>
              <p
                style={{
                  margin: "0 0 14px 0",
                  fontSize: "14px",
                  color: "var(--ink)",
                  lineHeight: "1.5",
                }}
              >
                ¿Estás seguro de retirar <strong>"{cosmeticoAEliminar.nombre}"</strong> de la colección de cosméticos?
              </p>
              <div
                style={{
                  padding: "12px 14px",
                  background: "rgba(185, 28, 28, 0.08)",
                  border: "1px solid rgba(185, 28, 28, 0.22)",
                  borderRadius: "4px",
                  fontSize: "12px",
                  color: "#991b1b",
                  lineHeight: "1.5",
                }}
              >
                Esta acción eliminará el cosmético y sus imágenes asociadas de forma permanente.
              </div>
            </div>
          ) : null
        }
      />

      {/* TOAST DE FEEDBACK VISUAL */}
      {toastMensaje && (
        <div className="toast">
          <Icon name="check" /> {toastMensaje}
        </div>
      )}
    </main>
  );
}

function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: number;
  note: string;
}) {
  return (
    <article className="stat-card">
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{note}</span>
    </article>
  );
}
