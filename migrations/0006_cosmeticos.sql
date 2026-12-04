-- =============================================================================
-- MAISON DES PARFUMS - MIGRACIÓN 0006
-- Propósito: Módulo independiente de Cosméticos con marcas normalizadas (FK)
-- =============================================================================

-- Permitir marcas compartidas (perfumes + cosméticos) o exclusivas de cosméticos
ALTER TABLE marcas ADD COLUMN en_perfumes INTEGER NOT NULL DEFAULT 1 CHECK(en_perfumes IN (0, 1));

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

CREATE INDEX IF NOT EXISTS idx_cosmeticos_estado ON cosmeticos(estado);
CREATE INDEX IF NOT EXISTS idx_cosmeticos_categoria ON cosmeticos(categoria);
CREATE INDEX IF NOT EXISTS idx_cosmeticos_marca ON cosmeticos(marca_id);
CREATE INDEX IF NOT EXISTS idx_imagenes_cosmetico_cosmetico ON imagenes_cosmetico(cosmetico_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_cosmetico_imagen_principal ON imagenes_cosmetico(cosmetico_id) WHERE es_principal = 1;

CREATE TRIGGER IF NOT EXISTS trg_cosmeticos_updated_at AFTER UPDATE ON cosmeticos
BEGIN
    UPDATE cosmeticos SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Enlazar el 4to banner del Hero de Cosmética hacia /cosmeticos si aún apunta a /contacto
UPDATE banners
SET texto_boton = 'Explorar cosméticos', enlace_url = '/cosmeticos'
WHERE ubicacion = 'hero_home' AND enlace_url = '/contacto' AND LOWER(titulo) LIKE '%cosm%';
