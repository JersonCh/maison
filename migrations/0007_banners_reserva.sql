-- =============================================================================
-- MAISON DES PARFUMS - MIGRACIÓN 0007
-- Propósito: Sincronizar los 4 banners Hero activos + 1 promo_mitad en producción
--            y pre-cargar las 30 diapositivas de reserva (activo = 0) en local y remoto.
-- =============================================================================

-- 1. Banners Hero activos base (sincronizados con el estado actual local)
INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'El arte de la distinción olfativa', 'Casas de autor y alta perfumería europea',
       'Descubre aromas que trascienden el tiempo y convierten tu esencia en una firma inolvidable.',
       'Ver Novedades', '/perfumes',
       'https://images.unsplash.com/photo-1622618991746-fe6004db3a47?auto=format&fit=crop&w=1800&q=90',
       'https://images.unsplash.com/photo-1622618991746-fe6004db3a47?auto=format&fit=crop&w=900&q=85',
       0, 1
WHERE NOT EXISTS (
  SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'El arte de la distinción olfativa'
);

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Encuentra una fragancia que hable por ti', 'Fragancias originales · Selección exclusiva',
       'Descubre aromas que trascienden el tiempo y convierten tu esencia en una firma inolvidable.',
       'Explorar perfumes', '/perfumes',
       'https://images.unsplash.com/photo-1594036436267-2750a8ab2ae2?auto=format&fit=crop&w=1800&q=90',
       'https://images.unsplash.com/photo-1594036436267-2750a8ab2ae2?auto=format&fit=crop&w=900&q=85',
       1, 1
WHERE NOT EXISTS (
  SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Encuentra una fragancia que hable por ti'
);

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Asesoría cercana y personalizada', 'Descubre notas creadas a la medida de tu estilo',
       'Descubre aromas que trascienden el tiempo y convierten tu esencia en una firma inolvidable.',
       'Hablar con un asesor', '/contacto',
       'https://images.unsplash.com/photo-1705936118918-870095881e61?auto=format&fit=crop&w=1800&q=90',
       'https://images.unsplash.com/photo-1705936118918-870095881e61?auto=format&fit=crop&w=900&q=85',
       2, 1
WHERE NOT EXISTS (
  SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Asesoría cercana y personalizada'
);

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Alta cosmética y cuidado de lujo', 'Cosmética selectiva · Selección exclusiva',
       'Descubre nuestra selección de cosmética selectiva y cuidado personal de las casas más prestigiosas.',
       'Explorar cosméticos', '/cosmeticos',
       'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1800&q=90',
       'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85',
       3, 1
WHERE NOT EXISTS (
  SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Alta cosmética y cuidado de lujo'
);

-- Banner promocional intermedio activo
INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'promo_mitad', 'Tu aroma habla antes que tú',
       'Recibe asesoría personalizada y encuentra esa fragancia que realmente se siente tuya.',
       NULL, 'Hablar con un asesor', '/contacto',
       'https://images.unsplash.com/photo-1672848700906-2b8ca62639e4?auto=format&fit=crop&w=900&q=85',
       NULL, 0, 1
WHERE NOT EXISTS (
  SELECT 1 FROM banners WHERE ubicacion = 'promo_mitad' AND titulo = 'Tu aroma habla antes que tú'
);

-- =============================================================================
-- 2. 30 Diapositivas Hero de reserva (activo = 0) listas para cargar fotografías
-- =============================================================================

-- Bloque 1 · Atemporales de Marca (#1 al #6)
INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Tu aroma habla antes que tú', 'Alta Perfumería · Selección Exclusiva',
       'Descubre nuestra colección de fragancias 100% originales elegidas para convertir tu esencia en una firma inolvidable.',
       'Explorar catálogo', '/perfumes', '/assets/imagenxdefecto.svg', NULL, 4, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Tu aroma habla antes que tú');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Perfumería original sin concesiones', 'Autenticidad Garantizada',
       'Cada pieza de nuestra selección cuenta con respaldo de autenticidad y curaduría experta.',
       'Conocer la colección', '/perfumes', '/assets/imagenxdefecto.svg', NULL, 5, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Perfumería original sin concesiones');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Curaduría olfativa con sello propio', 'Maison des Parfums · Curaduría',
       'Más que un catálogo: una selección pensada para acompañar cada etapa y momento de tu vida.',
       'Nuestra historia', '/nosotros', '/assets/imagenxdefecto.svg', NULL, 6, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Curaduría olfativa con sello propio');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Carácter, presencia y estela', 'Colección Masculina · Elegancia',
       'Aromas amaderados, especiados y frescos diseñados para dejar huella en cada encuentro.',
       'Perfumes de hombre', '/perfumes?genero=Hombre', '/assets/imagenxdefecto.svg', NULL, 7, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Carácter, presencia y estela');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Delicadeza que trasciende el tiempo', 'Colección Femenina · Sofisticación',
       'Composiciones florales, gourmand y empolvadas de las casas más deseadas del mundo.',
       'Perfumes de mujer', '/perfumes?genero=Mujer', '/assets/imagenxdefecto.svg', NULL, 8, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Delicadeza que trasciende el tiempo');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Aromas creados para el estilo propio', 'Fragancias Unisex · Sin Etiquetas',
       'Composiciones versátiles y modernas donde la única regla es cómo te hace sentir.',
       'Ver selección unisex', '/perfumes?genero=Unisex', '/assets/imagenxdefecto.svg', NULL, 9, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Aromas creados para el estilo propio');

-- Bloque 2 · Líneas Comerciales y Formatos (#7 al #12)
INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Lujo oriental y estela hipnótica', 'Perfumería Árabe · Alta Fijación',
       'Explora nuestra selección árabe con notas de oud, ámbar, vainilla y duración extraordinaria.',
       'Explorar árabes', '/perfumes?tipo=arabe', '/assets/imagenxdefecto.svg', NULL, 10, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Lujo oriental y estela hipnótica');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Creaciones exclusivas fuera de lo común', 'Perfumería de Autor · Nicho',
       'Composiciones artísticas con materias primas excepcionales para quienes buscan un aroma irrepetible.',
       'Descubrir nichos', '/perfumes?tipo=nicho', '/assets/imagenxdefecto.svg', NULL, 11, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Creaciones exclusivas fuera de lo común');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Los íconos de la alta perfumería', 'Grandes Casas · Diseñador',
       'Las firmas europeas más emblemáticas reunidas en una sola colección original.',
       'Ver diseñador', '/perfumes?tipo=disenador', '/assets/imagenxdefecto.svg', NULL, 12, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Los íconos de la alta perfumería');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Prueba tu próxima firma antes de elegir', 'Decants Oficiales · 3 ml · 5 ml · 10 ml',
       'Atomizadores de vidrio extraídos directamente del frasco original para descubrir nuevas joyas olfativas.',
       'Ver decants', '/perfumes?formato=decant', '/assets/imagenxdefecto.svg', NULL, 13, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Prueba tu próxima firma antes de elegir');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'La misma esencia original, mejor inversión', 'Selección Tester · Mismo Aroma',
       'Perfumes 100% auténticos en presentación tester para disfrutar tu fragancia diaria al mejor valor.',
       'Explorar testers', '/perfumes?formato=tester', '/assets/imagenxdefecto.svg', NULL, 14, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'La misma esencia original, mejor inversión');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Maquillaje y belleza de pasarela', 'Cosmética Selectiva · Maison',
       'Descubre nuestra selección de maquillaje y cuidado personal original de las casas más prestigiosas.',
       'Explorar cosméticos', '/cosmeticos', '/assets/imagenxdefecto.svg', NULL, 15, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Maquillaje y belleza de pasarela');

-- Bloque 3 · Temporadas y Ocasiones (#13 al #18)
INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Notas cítricas y marinas para el sol', 'Temporada de Verano · Frescura',
       'Fragancias luminosas, limpias y vibrantes pensadas para acompañarte en los días cálidos.',
       'Ver colección fresca', '/perfumes', '/assets/imagenxdefecto.svg', NULL, 16, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Notas cítricas y marinas para el sol');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Acordes ambarados y especiados', 'Colección de Otoño · Calidez',
       'El cambio de estación invita a fragancias envolventes con vainilla, haba tonka y maderas nobles.',
       'Explorar selección', '/perfumes', '/assets/imagenxdefecto.svg', NULL, 17, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Acordes ambarados y especiados');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Estelas profundas para noches frías', 'Invierno · Intensidad y Fijación',
       'Perfumes intensos, dulces y amaderados que proyectan elegancia durante horas.',
       'Descubrir intensos', '/perfumes?tipo=arabe', '/assets/imagenxdefecto.svg', NULL, 18, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Estelas profundas para noches frías');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Flores blancas y frescura sofisticada', 'Primavera · Renacer Olfativo',
       'Aromas radiantes, alegres y elegantes para celebrar el regreso de los días claros.',
       'Ver selección floral', '/perfumes?genero=Mujer', '/assets/imagenxdefecto.svg', NULL, 19, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Flores blancas y frescura sofisticada');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Fragancias hechas para destacar de noche', 'Edición Nocturna · Gala y Salidas',
       'Aromas seductores y magnéticos pensados para cenas, eventos y celebraciones especiales.',
       'Ver fragancias de noche', '/perfumes', '/assets/imagenxdefecto.svg', NULL, 20, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Fragancias hechas para destacar de noche');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Limpieza y distinción para tu jornada', 'Uso Diario · Elegancia Discreta',
       'Una selección versátil y equilibrada ideal para oficina, reuniones y tu rutina diaria.',
       'Explorar catálogo', '/perfumes?tipo=disenador', '/assets/imagenxdefecto.svg', NULL, 21, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Limpieza y distinción para tu jornada');

-- Bloque 4 · Fechas Comerciales y Festividades en Perú (#19 al #26)
INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Un aroma para recordar siempre', 'Especial San Valentín · Regalos',
       'Sorprende con un perfume original o una pieza de alta cosmética envuelta con distinción.',
       'Elegir regalo', '/perfumes', '/assets/imagenxdefecto.svg', NULL, 22, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Un aroma para recordar siempre');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Celebra tu esencia con distinción', '8 de Marzo · Día de la Mujer',
       'Descubre fragancias femeninas y cosmética selectiva pensadas para resaltar tu sello personal.',
       'Selección femenina', '/perfumes?genero=Mujer', '/assets/imagenxdefecto.svg', NULL, 23, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Celebra tu esencia con distinción');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'El detalle más memorable para mamá', 'Especial Día de la Madre',
       'Perfumes icónicos y cosmética de lujo 100% originales con asesoría personalizada para elegir sin fallar.',
       'Regalos para mamá', '/perfumes?genero=Mujer', '/assets/imagenxdefecto.svg', NULL, 24, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'El detalle más memorable para mamá');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Elegancia clásica para papá', 'Especial Día del Padre',
       'Una cuidada selección de fragancias masculinas de diseñador, árabes y nicho con presencia inolvidable.',
       'Regalos para papá', '/perfumes?genero=Hombre', '/assets/imagenxdefecto.svg', NULL, 25, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Elegancia clásica para papá');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Date el gusto que estabas esperando', 'Julio · Temporada de Celebración',
       'Renueva tu colección personal con los lanzamientos más pedidos de nuestra perfumería.',
       'Explorar novedades', '/perfumes', '/assets/imagenxdefecto.svg', NULL, 26, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Date el gusto que estabas esperando');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Celebramos con nuestra ciudad', 'Agosto en Tacna · Sede Oficial',
       'Visítanos en nuestra tienda física en Tacna o recibe asesoría directa para descubrir tu próxima fragancia.',
       'Visitar sede oficial', '/contacto', '/assets/imagenxdefecto.svg', NULL, 27, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Celebramos con nuestra ciudad');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Oportunidades únicas en alta perfumería', 'Selección Especial · Días Exclusivos',
       'Aprovecha precios especiales en nuestra selección de fragancias originales y cosmética de lujo.',
       'Ver oportunidades', '/perfumes', '/assets/imagenxdefecto.svg', NULL, 28, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Oportunidades únicas en alta perfumería');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'El arte de regalar emociones', 'Temporada Festiva · Navidad Maison',
       'Perfumes originales, decants y sets de cosmética listos para brillar en tus celebraciones de fin de año.',
       'Ver colección festiva', '/perfumes', '/assets/imagenxdefecto.svg', NULL, 29, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'El arte de regalar emociones');

-- Bloque 5 · Experiencia, Cosmética Específica y Conversión (#27 al #30)
INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Color, textura y acabado de pasarela', 'Cosmética Selectiva · Labiales y Rostro',
       'Fórmulas icónicas en labiales, rubores e iluminadores originales para elevar tu rutina diaria.',
       'Ver labiales', '/cosmeticos?tipo=Labiales', '/assets/imagenxdefecto.svg', NULL, 30, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Color, textura y acabado de pasarela');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Luminosidad y cuidado en cada paso', 'Skincare · Cuidado Facial',
       'Tratamientos selectivos para preparar, hidratar y realzar la belleza natural de tu piel.',
       'Ver skincare', '/cosmeticos?tipo=Skincare', '/assets/imagenxdefecto.svg', NULL, 31, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Luminosidad y cuidado en cada paso');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Llevamos el lujo a todo el Perú', 'Envíos Nacionales · Shalom y Olva',
       'Despachos seguros todos los jueves con empaque protegido desde Tacna hasta tu ciudad.',
       'Conocer envíos', '/envios', '/assets/imagenxdefecto.svg', NULL, 32, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Llevamos el lujo a todo el Perú');

INSERT INTO banners (ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo)
SELECT 'hero_home', 'Te ayudamos a elegir tu aroma ideal', 'Atención Personalizada · Tacna',
       'Visítanos en nuestra sede oficial en Mercadillo Bolognesi o escríbenos por WhatsApp para asesorarte según tu estilo.',
       'Hablar con un asesor', '/contacto', '/assets/imagenxdefecto.svg', NULL, 33, 0
WHERE NOT EXISTS (SELECT 1 FROM banners WHERE ubicacion = 'hero_home' AND titulo = 'Te ayudamos a elegir tu aroma ideal');
