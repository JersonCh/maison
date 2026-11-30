-- =============================================================================
-- MAISON DES PARFUMS - MIGRACIÓN 0004
-- Propósito: Añadir 4to banner en hero_home para próxima línea de cosméticos
-- =============================================================================

INSERT OR IGNORE INTO banners (
    id,
    ubicacion,
    titulo,
    subtitulo,
    descripcion,
    texto_boton,
    enlace_url,
    imagen_desktop_key,
    imagen_mobile_key,
    orden,
    activo
) VALUES (
    5,
    'hero_home',
    'Alta cosmética y cuidado de lujo',
    'Cosmética selectiva · Selección exclusiva',
    'Descubre nuestra selección de cosmética selectiva y cuidado personal de las casas más prestigiosas.',
    'Consultar selección',
    '/contacto',
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1800&q=90',
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85',
    3,
    1
);
