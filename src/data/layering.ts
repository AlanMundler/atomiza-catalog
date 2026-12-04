/**
 * Combinaciones de layering curadas a mano (investigación + práctica).
 *
 * Cada combo tiene un ANCLA (la fragancia más densa, va primero y en mayor
 * proporción) y un ACENTO (la más liviana, va arriba). Los slugs apuntan a
 * `perfumes.json`: nombres, precios y stock se leen de ahí, no se duplican acá.
 *
 * Criterio de curación: nota puente compartida + roles complementarios +
 * disponibilidad en stock. `confidence` distingue lo que está respaldado por
 * la comunidad (alta) de lo que es razonamiento por familias y notas (media).
 * No es una regla química: es un punto de partida (ver "qué evitar").
 */
type LayeringConfidence = 'alta' | 'media';

export interface LayeringCombo {
  /** id estable para anclas (#combo-slug) */
  slug: string;
  /** perfume que va primero: el más denso */
  anchorSlug: string;
  /** perfume que va arriba: el más liviano */
  accentSlug: string;
  title: string;
  /** por qué funciona, en criollo y sin promesas exageradas */
  why: string;
  ratio: string;
  occasion: string;
  season: string;
  /** respaldo: comunidad/fuentes vs razonamiento por familias y notas */
  confidence?: LayeringConfidence;
  /** de dónde sale la recomendación (para no vender humo) */
  source?: string;
}

export const layeringCombos: LayeringCombo[] = [
  // ——— Clásicos del stock (curaduría propia) ———
  {
    slug: 'dulce-con-filo',
    anchorSlug: 'angham',
    accentSlug: 'hawas-tropical',
    title: 'Dulce con filo',
    why: 'El verde mentolado le saca el empalago a la vainilla. Queda dulce, pero fresco para el día.',
    ratio: '2 sprays de la vainilla + 1 del verde',
    occasion: 'Tarde, salidas informales',
    season: 'Primavera y verano',
    confidence: 'media',
    source: 'Razonamiento: gourmand + verde (matriz de familias)',
  },
  {
    slug: 'limpio-con-caracter',
    anchorSlug: 'reflection',
    accentSlug: 'hayaati-gold-elixir',
    title: 'Limpio con carácter',
    why: 'El almizcle floral limpia el cuero y el azafrán. Queda prolijo para el día y se nota de cerca.',
    ratio: '2 sprays del almizcle + 1 del dulce especiado',
    occasion: 'Trabajo, salidas tempranas',
    season: 'Otoño y primavera',
    confidence: 'alta',
    source: 'Principio "musk lava cualquier dulce" (comunidad de perfumería árabe)',
  },
  {
    slug: 'oud-luminoso',
    anchorSlug: 'ameer-al-oudh',
    accentSlug: 'mayar',
    title: 'Oud luminoso',
    why: 'El floral frutal le saca un poco de humo al oud. Oscuro, pero con luz.',
    ratio: '3 sprays del oud + 1 del floral',
    occasion: 'Noche, ocasiones especiales',
    season: 'Otoño e invierno',
    confidence: 'alta',
    source: 'Canon cultural: oud + rosa/floral (Vogue Arabia, ELLE)',
  },
  {
    slug: 'femenino-en-capas',
    anchorSlug: 'emaan',
    accentSlug: 'l-intrude',
    title: 'Femenino en capas',
    why: 'Dos florales con azahar y bergamota. Se mezclan bien y quedan redondos.',
    ratio: '1 spray de cada uno, sobre crema neutra',
    occasion: 'Todo el día',
    season: 'Primavera y verano',
    confidence: 'alta',
    source: 'Nota puente verificada (azahar + bergamota + nardos)',
  },
  {
    slug: 'dulce-de-invierno',
    anchorSlug: 'the-kingdom-for-women',
    accentSlug: 'mayar',
    title: 'Dulce de invierno',
    why: 'Praliné y vainilla abajo, fruta arriba. El dulce se hace más liviano para lugares cerrados.',
    ratio: '2 sprays del gourmand + 1 del frutal',
    occasion: 'Salidas de noche',
    season: 'Otoño e invierno',
    confidence: 'media',
    source: 'Razonamiento: gourmand + frutal (nota puente: pera/casis)',
  },
  {
    slug: 'noche-de-cuero',
    anchorSlug: 'asad-elixir',
    accentSlug: 'yara',
    title: 'Noche de cuero',
    why: 'Cuero e incienso abajo, vainilla floral arriba. Dulce y ahumado. Ojo con la cantidad: los dos son fuertes.',
    ratio: '2 sprays del cuero + 1 de la vainilla',
    occasion: 'Noche, invierno',
    season: 'Otoño e invierno',
    confidence: 'alta',
    source: 'Contraste clásico cuero + vainilla (matriz + comunidad)',
  },

  // ——— Investigación 2026: pares validados por la comunidad ———
  {
    slug: 'pina-sobre-cuero',
    anchorSlug: 'asad-elixir',
    accentSlug: 'qaed-al-fursan',
    title: 'Piña sobre cuero',
    why: 'La piña y el azafrán le sacan peso al cuero. El ámbar que comparten los une.',
    ratio: '2 sprays del cuero + 2 de la piña',
    occasion: 'Noche, cita',
    season: 'Otoño e invierno',
    confidence: 'alta',
    source: 'r/fragranceclones: "Asad + Qaed Al Fursan (piña)"',
  },
  {
    slug: 'rosa-con-filo',
    anchorSlug: 'bade-e-al-oud-amethyst',
    accentSlug: 'asad-elixir',
    title: 'Rosa con filo',
    why: 'La rosa le baja el tono al cuero y el cuero evita que la rosa empalague. El pachulí está en los dos.',
    ratio: '2 sprays de la rosa + 1 del cuero',
    occasion: 'Noche, ocasión formal',
    season: 'Invierno',
    confidence: 'alta',
    source: 'r/fragranceclones: "Amethyst + Asad" (47 pts)',
  },
  {
    slug: 'fuego-avainillado',
    anchorSlug: 'ameer-al-oudh',
    accentSlug: '9pm',
    title: 'Fuego avainillado',
    why: 'El oud ahumado se suaviza con la lavanda y la manzana del 9PM. Comparten vainilla y sándalo.',
    ratio: '2 sprays del oud + 2 del 9PM',
    occasion: 'Noche, salidas',
    season: 'Invierno',
    confidence: 'alta',
    source: 'r/fragranceclones: "9PM + Ameer Al Oudh is amazing"',
  },
  {
    slug: 'coco-ahumado',
    anchorSlug: 'glacier-bold',
    accentSlug: 'ameer-al-oudh',
    title: 'Coco ahumado',
    why: 'El coco y la tonka solos son livianos; el oud de arriba les da peso y los oscurece.',
    ratio: '2 sprays del coco + 1 del oud',
    occasion: 'Noche, playa, verano',
    season: 'Primavera y verano',
    confidence: 'alta',
    source: 'Le Beau + By the Fireplace (Le Beau = Glacier Bold)',
  },
  {
    slug: 'pina-y-azafran',
    anchorSlug: 'now-rave',
    accentSlug: 'baroque-rouge-540',
    title: 'Piña y azafrán',
    why: 'El ahumado frutal y el dulce ambarado comparten almizcle y ámbar. El azafrán les da luz.',
    ratio: '2 sprays de la piña + 1 del ámbar',
    occasion: 'Cita, noche',
    season: 'Otoño e invierno',
    confidence: 'alta',
    source: 'r/fragrance: "Layering Aventus with BR540 works so well"',
  },
  {
    slug: 'azahar-con-pera',
    anchorSlug: 'tonic-malt',
    accentSlug: 'glacier-bella',
    title: 'Azahar con pera',
    why: 'La pera y la vainilla suavizan el cacao y el benjuí. La vainilla y la tonka los pegan.',
    ratio: '2 sprays del cacao + 1 de la pera',
    occasion: 'Noche, invierno',
    season: 'Otoño e invierno',
    confidence: 'media',
    source: 'Razonamiento: fougère + pera avainillada (Le Male Elixir + La Belle)',
  },
  {
    slug: 'almendra-y-ruibarbo',
    anchorSlug: 'luminous-sahara',
    accentSlug: 'delilah',
    title: 'Almendra y ruibarbo',
    why: 'El ruibarbo y el lichi le cortan el dulce a la almendra sin sacarle la cremosidad.',
    ratio: '2 sprays de las almendras + 1 del ruibarbo',
    occasion: 'Día especial, tarde',
    season: 'Primavera',
    confidence: 'alta',
    source: 'Principio Erba Pura/Althaïr + frutal (Delina ≈ Delilah)',
  },
  {
    slug: 'tabaco-tropical',
    anchorSlug: 'hercules',
    accentSlug: 'opulent-dubai',
    title: 'Tabaco tropical',
    why: 'El mango y el jengibre levantan el tabaco y el incienso sin endulzarlo.',
    ratio: '2 sprays del tabaco + 1 del mango',
    occasion: 'Noche, verano',
    season: 'Primavera y verano',
    confidence: 'media',
    source: 'Razonamiento: Herod + frutal tropical (Fragrantica)',
  },
  {
    slug: 'postre-en-capas',
    anchorSlug: 'the-kingdom-for-women',
    accentSlug: 'yara',
    title: 'Postre en capas',
    why: 'El praliné le da peso al Yara. Comparten sándalo y vainilla.',
    ratio: '1 spray del praliné + 2 del Yara',
    occasion: 'Día goloso, tarde fría',
    season: 'Otoño e invierno',
    confidence: 'alta',
    source: 'willitlayer: "The Kingdom + Yara" 9.3/10',
  },
  {
    slug: 'canela-y-limon',
    anchorSlug: 'qaed-al-fursan-untamed',
    accentSlug: 'dark-door-sport',
    title: 'Canela y limón',
    why: 'El limón y el pomelo cortan el caramelo y la canela. Queda para el día, con un fondo especiado.',
    ratio: '2 sprays del caramelo + 2 del cítrico',
    occasion: 'Día, primavera',
    season: 'Primavera',
    confidence: 'media',
    source: 'Razonamiento: dulce especiado + cítrico (comunidad árabe)',
  },
  {
    slug: 'miel-acuatica',
    anchorSlug: 'oud-lail-maleki',
    accentSlug: 'mayar-natural-intense',
    title: 'Miel acuática',
    why: 'El higo, el coco y el jazmín le dan aire a la miel y el caramelo. Comparten jazmín y sándalo.',
    ratio: '1 spray de la miel + 2 del acuático',
    occasion: 'Día cálido, tarde',
    season: 'Primavera y verano',
    confidence: 'media',
    source: 'Razonamiento: dulce + acuático (matriz de familias)',
  },
  {
    slug: 'pimienta-y-pina',
    anchorSlug: 'rouat-ajial',
    accentSlug: 'hawas-black',
    title: 'Pimienta y piña',
    why: 'La piña le saca lo seco a la pimienta y al incienso. Queda para el día.',
    ratio: '2 sprays del especiado + 1 de la fruta',
    occasion: 'Día a día, oficina',
    season: 'Todo el año',
    confidence: 'alta',
    source: 'Nota puente verificada (bergamota, jazmín, pachulí)',
  },
  {
    slug: 'miel-y-flor',
    anchorSlug: 'oud-lail-maleki',
    accentSlug: 'ameerat-al-arab-prive-rose',
    title: 'Miel y flor',
    why: 'La rosa y el jazmín le bajan el dulce a la miel. El ámbar la sostiene. Para la noche.',
    ratio: '2 sprays de la miel + 1 del floral',
    occasion: 'Noche, salida especial',
    season: 'Otoño e invierno',
    confidence: 'media',
    source: 'Razonamiento: dulce + floral (jazmín, gardenia, ámbar)',
  },
  {
    slug: 'frutal-con-cuerpo',
    anchorSlug: 'odyssey-mega-man',
    accentSlug: 'tropical-vibe',
    title: 'Frutal con cuerpo',
    why: 'La madera evita que la fruta se vuelva jugo. La piña y el almizcle le dan cuerpo.',
    ratio: '2 sprays de la madera + 1 del tropical',
    occasion: 'Día, verano',
    season: 'Primavera y verano',
    confidence: 'media',
    source: 'Razonamiento: amaderado + frutal tropical (bergamota, piña, almizcle)',
  },
  {
    slug: 'especiado-y-fruta',
    anchorSlug: 'hayaati-al-maleky',
    accentSlug: 'hawas-black',
    title: 'Especiado con fruta',
    why: 'La piña y el pachulí alivian el especiado. Queda para la oficina, con un fondo cálido.',
    ratio: '2 sprays del especiado + 1 de la fruta',
    occasion: 'Trabajo, día',
    season: 'Otoño y primavera',
    confidence: 'media',
    source: 'Nota puente verificada (bergamota, cedro, notas amaderadas)',
  },
  {
    slug: 'fresco-y-madera',
    anchorSlug: 'dark-door-sport',
    accentSlug: 'yeah',
    title: 'Fresco y madera',
    why: 'El cítrico amaderado le da borde a la fruta. Es el par más fácil para empezar.',
    ratio: '2 sprays del cítrico amaderado + 1 del frutal',
    occasion: 'Día a día, verano',
    season: 'Primavera y verano',
    confidence: 'media',
    source: 'Nota puente verificada (bergamota, jengibre, cedro)',
  },
];
