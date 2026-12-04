-- =============================================================================
-- MAISON DES PARFUMS - ESQUEMA ESTRUCTURAL UNIFICADO (D1 / SQLITE)
-- Archivo: 0001_schema.sql
-- Propósito: Definición limpia y definitiva de tablas, índices, disparadores y
--            configuración base inicial sin parches ni ALTER TABLE intermedios.
-- =============================================================================

PRAGMA foreign_keys = ON;

-- -----------------------------------------------------------------------------
-- 1. CATÁLOGO BASE Y CASAS DE PERFUMERÍA
-- -----------------------------------------------------------------------------

-- Marcas / Casas de Perfumería (Diseñador, Árabe, Nicho)
CREATE TABLE IF NOT EXISTS marcas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    descripcion TEXT,
    pais_origen TEXT,
    tipo_comercial TEXT DEFAULT 'disenador' CHECK(tipo_comercial IN ('disenador', 'arabe', 'nicho')),
    logo_key TEXT,
    en_perfumes INTEGER NOT NULL DEFAULT 1 CHECK(en_perfumes IN (0, 1)),
    activo INTEGER NOT NULL DEFAULT 1 CHECK(activo IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- Perfumes y Fragancias Principales
CREATE TABLE IF NOT EXISTS productos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    marca_id INTEGER NOT NULL REFERENCES marcas(id) ON DELETE RESTRICT,
    nombre TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    descripcion TEXT,
    tipo_comercial TEXT CHECK(tipo_comercial IS NULL OR tipo_comercial IN ('disenador', 'arabe', 'nicho')),
    genero TEXT NOT NULL CHECK(genero IN ('Hombre', 'Mujer', 'Unisex')),
    concentracion TEXT DEFAULT 'Eau de Parfum', -- EDP, EDT, Parfum, Extrait, Cologne
    anio_lanzamiento INTEGER CHECK(anio_lanzamiento IS NULL OR anio_lanzamiento > 1900),
    pais_origen TEXT,
    ocasion_uso TEXT,
    meta_titulo TEXT,
    meta_descripcion TEXT,
    etiqueta_destacada TEXT DEFAULT 'ninguna' CHECK(etiqueta_destacada IN ('ninguna', 'nuevo', 'mas_vendido', 'edicion_limitada')),
    estado TEXT NOT NULL DEFAULT 'borrador' CHECK(estado IN ('borrador', 'publicado', 'archivado')),
    es_destacado INTEGER NOT NULL DEFAULT 0 CHECK(es_destacado IN (0, 1)),
    es_tester INTEGER NOT NULL DEFAULT 0 CHECK(es_tester IN (0, 1)),
    publicado_en TEXT,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- Variantes de Tamaño, Presentación (Frascos Regulares y Decants Artesanales)
CREATE TABLE IF NOT EXISTS variantes_producto (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    sku TEXT UNIQUE,
    tamano_ml REAL NOT NULL CHECK(tamano_ml > 0),
    precio_centimos INTEGER NOT NULL CHECK(precio_centimos >= 0),
    precio_referencia_centimos INTEGER CHECK(precio_referencia_centimos IS NULL OR precio_referencia_centimos >= 0),
    tipo_presentacion TEXT NOT NULL DEFAULT 'frasco' CHECK(tipo_presentacion IN ('frasco', 'decant')),
    es_predeterminada INTEGER NOT NULL DEFAULT 0 CHECK(es_predeterminada IN (0, 1)),
    controla_stock INTEGER NOT NULL DEFAULT 0 CHECK(controla_stock IN (0, 1)),
    modalidad_disponibilidad TEXT NOT NULL DEFAULT 'venta_regular' 
        CHECK(modalidad_disponibilidad IN ('venta_regular', 'bajo_pedido', 'preventa')),
    activo INTEGER NOT NULL DEFAULT 1 CHECK(activo IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- Categorías Temáticas y Comerciales
CREATE TABLE IF NOT EXISTS categorias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    descripcion TEXT,
    imagen_key TEXT,
    orden INTEGER NOT NULL DEFAULT 0 CHECK(orden >= 0),
    activo INTEGER NOT NULL DEFAULT 1 CHECK(activo IN (0, 1))
);

-- Relación N:M Productos - Categorías
CREATE TABLE IF NOT EXISTS producto_categorias (
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    categoria_id INTEGER NOT NULL REFERENCES categorias(id) ON DELETE CASCADE,
    PRIMARY KEY (producto_id, categoria_id)
);

-- Galería de Imágenes Múltiples por Perfume (Cloudflare R2)
CREATE TABLE IF NOT EXISTS imagenes_producto (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    variante_id INTEGER REFERENCES variantes_producto(id) ON DELETE SET NULL,
    clave_archivo TEXT NOT NULL,
    texto_alternativo TEXT,
    orden INTEGER NOT NULL DEFAULT 0 CHECK(orden >= 0),
    es_principal INTEGER NOT NULL DEFAULT 0 CHECK(es_principal IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- Recomendaciones Manuales ("También te puede gustar")
CREATE TABLE IF NOT EXISTS productos_relacionados (
    producto_origen_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    producto_relacionado_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    orden INTEGER NOT NULL DEFAULT 0 CHECK(orden >= 0),
    PRIMARY KEY (producto_origen_id, producto_relacionado_id),
    CHECK (producto_origen_id <> producto_relacionado_id)
);

-- -----------------------------------------------------------------------------
-- 2. CONTENIDO ESPECIALIZADO DE PERFUMERÍA (PIRÁMIDE OLFATIVA)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS familias_olfativas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    descripcion TEXT
);

CREATE TABLE IF NOT EXISTS producto_familias_olfativas (
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    familia_olfativa_id INTEGER NOT NULL REFERENCES familias_olfativas(id) ON DELETE CASCADE,
    PRIMARY KEY (producto_id, familia_olfativa_id)
);

CREATE TABLE IF NOT EXISTS notas_aromaticas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    imagen_key TEXT
);

-- Pirámide Olfativa (Salida, Corazón y Fondo)
CREATE TABLE IF NOT EXISTS producto_notas (
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    nota_aromatica_id INTEGER NOT NULL REFERENCES notas_aromaticas(id) ON DELETE CASCADE,
    etapa TEXT NOT NULL CHECK(etapa IN ('salida', 'corazon', 'fondo')),
    PRIMARY KEY (producto_id, nota_aromatica_id, etapa)
);

-- -----------------------------------------------------------------------------
-- 3. COLECCIONES COMERCIALES Y BANNERS (CARRUSELES MULTIDIAPOSITIVA)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS colecciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    descripcion TEXT,
    imagen_key TEXT,
    tipo_presentacion TEXT NOT NULL DEFAULT 'carrusel' CHECK(tipo_presentacion IN ('carrusel', 'grilla')),
    orden INTEGER NOT NULL DEFAULT 0 CHECK(orden >= 0),
    estado TEXT NOT NULL DEFAULT 'publicado' CHECK(estado IN ('borrador', 'publicado', 'archivado')),
    publicado_en TEXT
);

CREATE TABLE IF NOT EXISTS coleccion_productos (
    coleccion_id INTEGER NOT NULL REFERENCES colecciones(id) ON DELETE CASCADE,
    producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    orden INTEGER NOT NULL DEFAULT 0 CHECK(orden >= 0),
    PRIMARY KEY (coleccion_id, producto_id)
);

CREATE TABLE IF NOT EXISTS banners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ubicacion TEXT NOT NULL,              -- 'hero_home', 'promo_mitad', 'barra_anuncio'
    titulo TEXT,
    subtitulo TEXT,
    descripcion TEXT,
    texto_boton TEXT,
    enlace_url TEXT,
    imagen_desktop_key TEXT NOT NULL,     -- Imagen PC (R2)
    imagen_mobile_key TEXT,               -- Imagen Smartphone (R2)
    orden INTEGER NOT NULL DEFAULT 0 CHECK(orden >= 0),
    activo INTEGER NOT NULL DEFAULT 1 CHECK(activo IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- -----------------------------------------------------------------------------
-- 4. INVENTARIO Y MOVIMIENTOS HISTÓRICOS
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS almacenes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    ubicacion TEXT,
    activo INTEGER NOT NULL DEFAULT 1 CHECK(activo IN (0, 1))
);

CREATE TABLE IF NOT EXISTS inventario (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    variante_id INTEGER NOT NULL REFERENCES variantes_producto(id) ON DELETE RESTRICT,
    almacen_id INTEGER NOT NULL REFERENCES almacenes(id) ON DELETE RESTRICT,
    cantidad_disponible INTEGER NOT NULL DEFAULT 0 CHECK(cantidad_disponible >= 0),
    cantidad_reservada INTEGER NOT NULL DEFAULT 0 CHECK(cantidad_reservada >= 0),
    cantidad_minima INTEGER NOT NULL DEFAULT 0 CHECK(cantidad_minima >= 0),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    UNIQUE(variante_id, almacen_id)
);

-- -----------------------------------------------------------------------------
-- 5. USUARIOS ADMINISTRADORES Y SESIONES
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS usuarios_admin (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    correo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    hash_contrasena TEXT NOT NULL,
    rol TEXT NOT NULL DEFAULT 'editor' CHECK(rol IN ('superadmin', 'administrador', 'editor')),
    activo INTEGER NOT NULL DEFAULT 1 CHECK(activo IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE TABLE IF NOT EXISTS sesiones_admin (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_admin_id INTEGER NOT NULL REFERENCES usuarios_admin(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expira_en TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE TABLE IF NOT EXISTS historial_admin (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_admin_id INTEGER REFERENCES usuarios_admin(id) ON DELETE SET NULL,
    accion TEXT NOT NULL,
    tipo_entidad TEXT NOT NULL,
    entidad_id INTEGER,
    detalles TEXT,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE TABLE IF NOT EXISTS movimientos_inventario (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    variante_id INTEGER NOT NULL REFERENCES variantes_producto(id) ON DELETE RESTRICT,
    almacen_id INTEGER NOT NULL REFERENCES almacenes(id) ON DELETE RESTRICT,
    tipo TEXT NOT NULL CHECK(tipo IN ('ENTRADA', 'SALIDA_VENTA', 'AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO', 'RESERVA', 'LIBERACION')),
    cantidad INTEGER NOT NULL CHECK(cantidad > 0),
    motivo TEXT,
    usuario_admin_id INTEGER REFERENCES usuarios_admin(id) ON DELETE SET NULL,
    referencia TEXT,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- -----------------------------------------------------------------------------
-- 6. GESTIÓN DE PEDIDOS Y CONSULTAS WHATSAPP
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo_pedido TEXT NOT NULL UNIQUE,
    cliente_nombre TEXT NOT NULL,
    cliente_telefono TEXT NOT NULL,
    cliente_direccion TEXT,
    ciudad TEXT DEFAULT 'Lima',
    subtotal_centimos INTEGER NOT NULL CHECK(subtotal_centimos >= 0),
    costo_envio_centimos INTEGER NOT NULL DEFAULT 0 CHECK(costo_envio_centimos >= 0),
    total_centimos INTEGER NOT NULL CHECK(total_centimos >= 0),
    estado TEXT NOT NULL DEFAULT 'pendiente_whatsapp' 
        CHECK(estado IN ('pendiente_whatsapp', 'confirmado', 'pagado', 'enviado', 'entregado', 'cancelado')),
    metodo_pago_coordinado TEXT,
    notas_cliente TEXT,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE TABLE IF NOT EXISTS pedido_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    variante_id INTEGER REFERENCES variantes_producto(id) ON DELETE RESTRICT,
    producto_nombre_historico TEXT NOT NULL,
    tamano_ml_historico REAL NOT NULL,
    precio_unitario_centimos INTEGER NOT NULL CHECK(precio_unitario_centimos >= 0),
    cantidad INTEGER NOT NULL CHECK(cantidad > 0)
);

-- -----------------------------------------------------------------------------
-- 7. CONFIGURACIÓN INSTITUCIONAL Y COMERCIAL
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS configuracion_tienda (
    clave TEXT PRIMARY KEY,
    valor TEXT,
    descripcion TEXT,
    categoria TEXT NOT NULL DEFAULT 'general',
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- -----------------------------------------------------------------------------
-- 7B. CATÁLOGO INDEPENDIENTE DE COSMÉTICOS
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS cosmeticos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    marca_id INTEGER NOT NULL REFERENCES marcas(id) ON DELETE RESTRICT,
    nombre TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    categoria TEXT NOT NULL DEFAULT 'Rostro' CHECK(categoria IN ('Labios', 'Rostro', 'Ojos y Cejas', 'Cuidado', 'Otros')),
    precio_centimos INTEGER NOT NULL CHECK(precio_centimos >= 0),
    precio_referencia_centimos INTEGER CHECK(precio_referencia_centimos IS NULL OR precio_referencia_centimos >= 0),
    descripcion TEXT,
    caracteristicas TEXT,
    etiqueta_destacada TEXT NOT NULL DEFAULT 'ninguna' CHECK(etiqueta_destacada IN ('ninguna', 'nuevo', 'mas_vendido', 'edicion_limitada')),
    estado TEXT NOT NULL DEFAULT 'borrador' CHECK(estado IN ('borrador', 'publicado', 'archivado')),
    es_destacado INTEGER NOT NULL DEFAULT 0 CHECK(es_destacado IN (0, 1)),
    publicado_en TEXT,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE TABLE IF NOT EXISTS imagenes_cosmetico (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cosmetico_id INTEGER NOT NULL REFERENCES cosmeticos(id) ON DELETE CASCADE,
    clave_archivo TEXT NOT NULL,
    texto_alternativo TEXT,
    orden INTEGER NOT NULL DEFAULT 0 CHECK(orden >= 0),
    es_principal INTEGER NOT NULL DEFAULT 0 CHECK(es_principal IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- -----------------------------------------------------------------------------
-- 8. ÍNDICES OPTIMIZADOS
-- -----------------------------------------------------------------------------

-- Filtros de catálogo y búsquedas
CREATE INDEX IF NOT EXISTS idx_productos_marca ON productos(marca_id);
CREATE INDEX IF NOT EXISTS idx_productos_genero ON productos(genero);
CREATE INDEX IF NOT EXISTS idx_productos_estado ON productos(estado);
CREATE INDEX IF NOT EXISTS idx_variantes_producto ON variantes_producto(producto_id);
CREATE INDEX IF NOT EXISTS idx_variantes_tipo_presentacion ON variantes_producto(producto_id, tipo_presentacion);

-- Índices inversos en tablas intermedias
CREATE INDEX IF NOT EXISTS idx_producto_categorias_cat ON producto_categorias(categoria_id);
CREATE INDEX IF NOT EXISTS idx_producto_familias_fam ON producto_familias_olfativas(familia_olfativa_id);
CREATE INDEX IF NOT EXISTS idx_producto_notas_nota ON producto_notas(nota_aromatica_id);
CREATE INDEX IF NOT EXISTS idx_coleccion_productos_prod ON coleccion_productos(producto_id);
CREATE INDEX IF NOT EXISTS idx_productos_relacionados_rel ON productos_relacionados(producto_relacionado_id);

-- Banners y carruseles
CREATE INDEX IF NOT EXISTS idx_banners_ubicacion ON banners(ubicacion, orden, activo);

-- Pedidos e inventario
CREATE INDEX IF NOT EXISTS idx_pedidos_estado ON pedidos(estado);
CREATE INDEX IF NOT EXISTS idx_movimientos_inv_fecha ON movimientos_inventario(created_at);

-- Índice único parcial: máximo una imagen principal por producto
CREATE UNIQUE INDEX IF NOT EXISTS idx_producto_imagen_principal 
ON imagenes_producto(producto_id) WHERE es_principal = 1;

-- Cosméticos
CREATE INDEX IF NOT EXISTS idx_cosmeticos_estado ON cosmeticos(estado);
CREATE INDEX IF NOT EXISTS idx_cosmeticos_categoria ON cosmeticos(categoria);
CREATE INDEX IF NOT EXISTS idx_cosmeticos_marca ON cosmeticos(marca_id);
CREATE INDEX IF NOT EXISTS idx_imagenes_cosmetico_cosmetico ON imagenes_cosmetico(cosmetico_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_cosmetico_imagen_principal
ON imagenes_cosmetico(cosmetico_id) WHERE es_principal = 1;

-- -----------------------------------------------------------------------------
-- 9. TRIGGERS PARA ACTUALIZACIÓN AUTOMÁTICA DE updated_at
-- -----------------------------------------------------------------------------

CREATE TRIGGER IF NOT EXISTS trg_marcas_updated_at AFTER UPDATE ON marcas
BEGIN
    UPDATE marcas SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_productos_updated_at AFTER UPDATE ON productos
BEGIN
    UPDATE productos SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_variantes_updated_at AFTER UPDATE ON variantes_producto
BEGIN
    UPDATE variantes_producto SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_banners_updated_at AFTER UPDATE ON banners
BEGIN
    UPDATE banners SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_inventario_updated_at AFTER UPDATE ON inventario
BEGIN
    UPDATE inventario SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_pedidos_updated_at AFTER UPDATE ON pedidos
BEGIN
    UPDATE pedidos SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_configuracion_updated_at AFTER UPDATE ON configuracion_tienda
BEGIN
    UPDATE configuracion_tienda SET updated_at = CURRENT_TIMESTAMP WHERE clave = NEW.clave;
END;

CREATE TRIGGER IF NOT EXISTS trg_cosmeticos_updated_at AFTER UPDATE ON cosmeticos
BEGIN
    UPDATE cosmeticos SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- -----------------------------------------------------------------------------
-- 10. VALORES INICIALES POR DEFECTO DEL SISTEMA
-- -----------------------------------------------------------------------------

INSERT OR IGNORE INTO configuracion_tienda (clave, valor, descripcion, categoria) VALUES
('whatsapp_pedidos', '954159831', 'Número de WhatsApp que recibe las órdenes de compra', 'contacto'),
('whatsapp_mensaje_intro', 'Hola Maison des Parfums, deseo solicitar el siguiente pedido:', 'Encabezado del mensaje de compra', 'contacto'),
('instagram_url', 'https://www.instagram.com/maisondesparfums.pe', 'Enlace al perfil de Instagram', 'redes'),
('facebook_url', 'https://www.facebook.com/people/Maison-des-parfums/100048439826477', 'Enlace al perfil de Facebook', 'redes'),
('tiktok_url', 'https://www.tiktok.com/@maisondesparfums.pe', 'Enlace al canal de TikTok', 'redes'),
('horario_comercial', 'Lunes a sábado · 10:00 am - 8:00 pm', 'Horario de atención al cliente', 'contacto'),
('email_contacto', 'maisondesparfums.peru@gmail.com', 'Correo electrónico de contacto y atención', 'contacto'),
('anuncio_superior_texto', '🚚 Despachos los jueves a todo el Perú por Shalom y Olva Courier · Fragancias 100% originales', 'Texto de la barra de anuncios superior', 'anuncios'),
('anuncio_superior_activo', '1', '1: visible, 0: oculto', 'anuncios'),
('direccion_local', 'Centro Comercial Mercadillo Bolognesi', 'Nombre de la sede o galería', 'ubicacion'),
('direccion_interior', 'Puerta 4 - 1ra Fila - Int. D-312', 'Detalle de puerta e interior', 'ubicacion'),
('direccion_avenida', 'Av. Crnl. Mendoza Nº 1945', 'Avenida o calle principal', 'ubicacion'),
('direccion_ciudad', 'Tacna, Perú', 'Ciudad y país de la sede física', 'ubicacion'),
('google_maps_link', 'https://maps.app.goo.gl/XDkotmawNbUdNEyb7', 'Enlace directo para abrir en Google Maps', 'ubicacion'),
('mapa_embed_url', 'https://maps.google.com/maps?q=Mercadillo+Bolognesi,+Av.+Coronel+Mendoza,+Tacna&t=&z=17&ie=UTF8&iwloc=&output=embed', 'URL para incrustar mapa interactivo', 'ubicacion'),
('waze_link', 'https://waze.com/ul?q=Mercadillo+Bolognesi+Tacna', 'Enlace directo para navegación en Waze', 'ubicacion');

-- Almacén principal por defecto
INSERT OR IGNORE INTO almacenes (id, nombre, ubicacion, activo) VALUES
(1, 'Sede Principal Tacna', 'Tacna, Perú', 1);

