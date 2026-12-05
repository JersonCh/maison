-- =============================================================================
-- MAISON DES PARFUMS - MIGRACIÓN 0007
-- Propósito: Sincronizar los 4 banners Hero activos + 1 promo_mitad en producción
--            y pre-cargar las 30 diapositivas de reserva (activo = 0) en local y remoto.
-- =============================================================================

WITH semillas(ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url, imagen_desktop_key, imagen_mobile_key, orden, activo) AS (
  VALUES
    -- 1. Banners activos base (4 hero_home + 1 promo_mitad)
    (NULL, 'El arte de la distinción olfativa', 'Casas de autor y alta perfumería europea', 'Descubre aromas que trascienden el tiempo y convierten tu esencia en una firma inolvidable.', 'Ver Novedades', '/perfumes', 'https://images.unsplash.com/photo-1622618991746-fe6004db3a47?auto=format&fit=crop&w=1800&q=90', 'https://images.unsplash.com/photo-1622618991746-fe6004db3a47?auto=format&fit=crop&w=900&q=85', 0, 1),
    (NULL, 'Encuentra una fragancia que hable por ti', 'Fragancias originales · Selección exclusiva', 'Descubre aromas que trascienden el tiempo y convierten tu esencia en una firma inolvidable.', 'Explorar perfumes', '/perfumes', 'https://images.unsplash.com/photo-1594036436267-2750a8ab2ae2?auto=format&fit=crop&w=1800&q=90', 'https://images.unsplash.com/photo-1594036436267-2750a8ab2ae2?auto=format&fit=crop&w=900&q=85', 1, 1),
    (NULL, 'Asesoría cercana y personalizada', 'Descubre notas creadas a la medida de tu estilo', 'Descubre aromas que trascienden el tiempo y convierten tu esencia en una firma inolvidable.', 'Hablar con un asesor', '/contacto', 'https://images.unsplash.com/photo-1705936118918-870095881e61?auto=format&fit=crop&w=1800&q=90', 'https://images.unsplash.com/photo-1705936118918-870095881e61?auto=format&fit=crop&w=900&q=85', 2, 1),
    (NULL, 'Alta cosmética y cuidado de lujo', 'Cosmética selectiva · Selección exclusiva', 'Descubre nuestra selección de cosmética selectiva y cuidado personal de las casas más prestigiosas.', 'Explorar cosméticos', '/cosmeticos', 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1800&q=90', 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85', 3, 1),
    ('promo_mitad', 'Tu aroma habla antes que tú', 'Recibe asesoría personalizada y encuentra esa fragancia que realmente se siente tuya.', NULL, 'Hablar con un asesor', '/contacto', 'https://images.unsplash.com/photo-1672848700906-2b8ca62639e4?auto=format&fit=crop&w=900&q=85', NULL, 0, 1),

    -- 2. 30 Diapositivas Hero de reserva (activo = 0)
    (NULL, 'Tu aroma habla antes que tú', 'Alta Perfumería · Selección Exclusiva', 'Descubre nuestra colección de fragancias 100% originales elegidas para convertir tu esencia en una firma inolvidable.', 'Explorar catálogo', '/perfumes', NULL, NULL, 4, 0),
    (NULL, 'Perfumería original sin concesiones', 'Autenticidad Garantizada', 'Cada pieza de nuestra selección cuenta con respaldo de autenticidad y curaduría experta.', 'Conocer la colección', '/perfumes', NULL, NULL, 5, 0),
    (NULL, 'Curaduría olfativa con sello propio', 'Maison des Parfums · Curaduría', 'Más que un catálogo: una selección pensada para acompañar cada etapa y momento de tu vida.', 'Nuestra historia', '/nosotros', NULL, NULL, 6, 0),
    (NULL, 'Carácter, presencia y estela', 'Colección Masculina · Elegancia', 'Aromas amaderados, especiados y frescos diseñados para dejar huella en cada encuentro.', 'Perfumes de hombre', '/perfumes?genero=Hombre', NULL, NULL, 7, 0),
    (NULL, 'Delicadeza que trasciende el tiempo', 'Colección Femenina · Sofisticación', 'Composiciones florales, gourmand y empolvadas de las casas más deseadas del mundo.', 'Perfumes de mujer', '/perfumes?genero=Mujer', NULL, NULL, 8, 0),
    (NULL, 'Aromas creados para el estilo propio', 'Fragancias Unisex · Sin Etiquetas', 'Composiciones versátiles y modernas donde la única regla es cómo te hace sentir.', 'Ver selección unisex', '/perfumes?genero=Unisex', NULL, NULL, 9, 0),
    (NULL, 'Lujo oriental y estela hipnótica', 'Perfumería Árabe · Alta Fijación', 'Explora nuestra selección árabe con notas de oud, ámbar, vainilla y duración extraordinaria.', 'Explorar árabes', '/perfumes?tipo=arabe', NULL, NULL, 10, 0),
    (NULL, 'Creaciones exclusivas fuera de lo común', 'Perfumería de Autor · Nicho', 'Composiciones artísticas con materias primas excepcionales para quienes buscan un aroma irrepetible.', 'Descubrir nichos', '/perfumes?tipo=nicho', NULL, NULL, 11, 0),
    (NULL, 'Los íconos de la alta perfumería', 'Grandes Casas · Diseñador', 'Las firmas europeas más emblemáticas reunidas en una sola colección original.', 'Ver diseñador', '/perfumes?tipo=disenador', NULL, NULL, 12, 0),
    (NULL, 'Prueba tu próxima firma antes de elegir', 'Decants Oficiales · 3 ml · 5 ml · 10 ml', 'Atomizadores de vidrio extraídos directamente del frasco original para descubrir nuevas joyas olfativas.', 'Ver decants', '/perfumes?formato=decant', NULL, NULL, 13, 0),
    (NULL, 'La misma esencia original, mejor inversión', 'Selección Tester · Mismo Aroma', 'Perfumes 100% auténticos en presentación tester para disfrutar tu fragancia diaria al mejor valor.', 'Explorar testers', '/perfumes?formato=tester', NULL, NULL, 14, 0),
    (NULL, 'Maquillaje y belleza de pasarela', 'Cosmética Selectiva · Maison', 'Descubre nuestra selección de maquillaje y cuidado personal original de las casas más prestigiosas.', 'Explorar cosméticos', '/cosmeticos', NULL, NULL, 15, 0),
    (NULL, 'Notas cítricas y marinas para el sol', 'Temporada de Verano · Frescura', 'Fragancias luminosas, limpias y vibrantes pensadas para acompañarte en los días cálidos.', 'Ver colección fresca', '/perfumes', NULL, NULL, 16, 0),
    (NULL, 'Acordes ambarados y especiados', 'Colección de Otoño · Calidez', 'El cambio de estación invita a fragancias envolventes con vainilla, haba tonka y maderas nobles.', 'Explorar selección', '/perfumes', NULL, NULL, 17, 0),
    (NULL, 'Estelas profundas para noches frías', 'Invierno · Intensidad y Fijación', 'Perfumes intensos, dulces y amaderados que proyectan elegancia durante horas.', 'Descubrir intensos', '/perfumes?tipo=arabe', NULL, NULL, 18, 0),
    (NULL, 'Flores blancas y frescura sofisticada', 'Primavera · Renacer Olfativo', 'Aromas radiantes, alegres y elegantes para celebrar el regreso de los días claros.', 'Ver selección floral', '/perfumes?genero=Mujer', NULL, NULL, 19, 0),
    (NULL, 'Fragancias hechas para destacar de noche', 'Edición Nocturna · Gala y Salidas', 'Aromas seductores y magnéticos pensados para cenas, eventos y celebraciones especiales.', 'Ver fragancias de noche', '/perfumes', NULL, NULL, 20, 0),
    (NULL, 'Limpieza y distinción para tu jornada', 'Uso Diario · Elegancia Discreta', 'Una selección versátil y equilibrada ideal para oficina, reuniones y tu rutina diaria.', 'Explorar catálogo', '/perfumes?tipo=disenador', NULL, NULL, 21, 0),
    (NULL, 'Un aroma para recordar siempre', 'Especial San Valentín · Regalos', 'Sorprende con un perfume original o una pieza de alta cosmética envuelta con distinción.', 'Elegir regalo', '/perfumes', NULL, NULL, 22, 0),
    (NULL, 'Celebra tu esencia con distinción', '8 de Marzo · Día de la Mujer', 'Descubre fragancias femeninas y cosmética selectiva pensadas para resaltar tu sello personal.', 'Selección femenina', '/perfumes?genero=Mujer', NULL, NULL, 23, 0),
    (NULL, 'El detalle más memorable para mamá', 'Especial Día de la Madre', 'Perfumes icónicos y cosmética de lujo 100% originales con asesoría personalizada para elegir sin fallar.', 'Regalos para mamá', '/perfumes?genero=Mujer', NULL, NULL, 24, 0),
    (NULL, 'Elegancia clásica para papá', 'Especial Día del Padre', 'Una cuidada selección de fragancias masculinas de diseñador, árabes y nicho con presencia inolvidable.', 'Regalos para papá', '/perfumes?genero=Hombre', NULL, NULL, 25, 0),
    (NULL, 'Date el gusto que estabas esperando', 'Julio · Temporada de Celebración', 'Renueva tu colección personal con los lanzamientos más pedidos de nuestra perfumería.', 'Explorar novedades', '/perfumes', NULL, NULL, 26, 0),
    (NULL, 'Celebramos con nuestra ciudad', 'Agosto en Tacna · Sede Oficial', 'Visítanos en nuestra tienda física en Tacna o recibe asesoría directa para descubrir tu próxima fragancia.', 'Visitar sede oficial', '/contacto', NULL, NULL, 27, 0),
    (NULL, 'Oportunidades únicas en alta perfumería', 'Selección Especial · Días Exclusivos', 'Aprovecha precios especiales en nuestra selección de fragancias originales y cosmética de lujo.', 'Ver oportunidades', '/perfumes', NULL, NULL, 28, 0),
    (NULL, 'El arte de regalar emociones', 'Temporada Festiva · Navidad Maison', 'Perfumes originales, decants y sets de cosmética listos para brillar en tus celebraciones de fin de año.', 'Ver colección festiva', '/perfumes', NULL, NULL, 29, 0),
    (NULL, 'Color, textura y acabado de pasarela', 'Cosmética Selectiva · Labiales y Rostro', 'Fórmulas icónicas en labiales, rubores e iluminadores originales para elevar tu rutina diaria.', 'Ver labiales', '/cosmeticos?tipo=Labiales', NULL, NULL, 30, 0),
    (NULL, 'Luminosidad y cuidado en cada paso', 'Skincare · Cuidado Facial', 'Tratamientos selectivos para preparar, hidratar y realzar la belleza natural de tu piel.', 'Ver skincare', '/cosmeticos?tipo=Skincare', NULL, NULL, 31, 0),
    (NULL, 'Llevamos el lujo a todo el Perú', 'Envíos Nacionales · Shalom y Olva', 'Despachos seguros todos los jueves con empaque protegido desde Tacna hasta tu ciudad.', 'Conocer envíos', '/envios', NULL, NULL, 32, 0),
    (NULL, 'Te ayudamos a elegir tu aroma ideal', 'Atención Personalizada · Tacna', 'Visítanos en nuestra sede oficial en Mercadillo Bolognesi o escríbenos por WhatsApp para asesorarte según tu estilo.', 'Hablar con un asesor', '/contacto', NULL, NULL, 33, 0)
)
INSERT INTO banners (
  ubicacion, titulo, subtitulo, descripcion, texto_boton, enlace_url,
  imagen_desktop_key, imagen_mobile_key, orden, activo
)
SELECT
  COALESCE(s.ubicacion, 'hero_home'),
  s.titulo,
  s.subtitulo,
  s.descripcion,
  s.texto_boton,
  s.enlace_url,
  COALESCE(s.imagen_desktop_key, '/assets/imagenxdefecto.svg'),
  s.imagen_mobile_key,
  s.orden,
  s.activo
FROM semillas s
WHERE NOT EXISTS (
  SELECT 1
  FROM banners b
  WHERE b.ubicacion = COALESCE(s.ubicacion, 'hero_home')
    AND b.titulo = s.titulo
);
