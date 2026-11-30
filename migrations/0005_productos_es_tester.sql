-- =============================================================================
-- MAISON DES PARFUMS - MIGRACIÓN 0005
-- Propósito: Añadir campo es_tester en productos y marcar automáticamente
--            los testers existentes registrados por nombre.
-- =============================================================================

ALTER TABLE productos ADD COLUMN es_tester INTEGER NOT NULL DEFAULT 0 CHECK(es_tester IN (0, 1));
UPDATE productos SET es_tester = 1 WHERE LOWER(nombre) LIKE '%tester%';
