-- =============================================================================
-- MAISON DES PARFUMS - MIGRACIÓN 0003
-- Propósito: Permitir que marcas.pais_origen sea nulable (NULL por defecto)
--            en Cloudflare D1 sin tocar filas ni llaves foráneas de productos.
-- =============================================================================

DROP TABLE IF EXISTS marcas_nueva;
ALTER TABLE marcas ADD COLUMN pais_origen_tmp TEXT;
UPDATE marcas SET pais_origen_tmp = NULLIF(TRIM(pais_origen), '') WHERE pais_origen IS NOT NULL;
ALTER TABLE marcas DROP COLUMN pais_origen;
ALTER TABLE marcas RENAME COLUMN pais_origen_tmp TO pais_origen;
