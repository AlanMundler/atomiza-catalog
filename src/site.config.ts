// =============================================================
// CONFIGURACIÓN DEL EMPRENDIMIENTO
// -------------------------------------------------------------
// Para reutilizar este sitio en otro negocio, editá SOLO este
// archivo: nombre, redes, WhatsApp, textos del pedido y las
// claves de almacenamiento local.
//
// El base path (ruta base del sitio en GitHub Pages) sale de
// `astro.config.mjs` (env BASE_PATH); acá solo se expone via
// `import.meta.env.BASE_URL`, no hace falta tocarlo.
// =============================================================

export const site = {
  name: 'ΛTOMIZΛ',
  namePlain: 'ATOMIZA',
  tagline: 'Decants de autor',
  description: 'Boutique de perfumes de lujo en decants de 5ml.',
  locale: 'es_AR',
  basePath: import.meta.env.BASE_URL,
  // Incrementar cuando cambie el catálogo publicado para invalidar la
  // caché local `perfumes-data` en los navegadores de los visitantes.
  // (v8: imagen rouat-ajial svg→avif; v9: misma foto recompuesta con ?v=2
  // para forzar descarga fresca — los navegadores cacheaban la anterior;
  // v10: reencuadre más grande con ?v=3; v11: foto nueva del dueño con ?v=4;
  // v12: talles frasco original 90/100ml en 4 perfumes;
  // v13: anclaje = precio frasco nuestro + $5.000 en esos 4;
  // v14: So Candid y Yara Elixir agregados al catálogo;
  // v15: corregidas inspiraciones (So Scandal! y Yum Boujee Marshmallow | 81);
  // v16: banner de cookies propio (CookieBanner) + fixes auditoría UI)
  // v17: precio Liam 6000→10000 (invalida caché local con precio viejo)
  // v18: Hawas Black vuelve a stock (0→10))
  // v19: 6 perfumes nuevos (Odyssey Aqua, Hawas for Him, Yara Moi, Yara, Salvo, Untold))
  // v20: 9 perfumes nuevos (Amethyst, Victoria, Pacific Aura, Mandarin Sky Elixir, Aquatica, Asad Elixir, Mayar Cherry, Kobra, Touch Amber))
  // v21: Philos Pura agregado al catálogo)
  // v22: frascos 100ml en 8 perfumes (Hawas Tropical/Ice, Philos Pura, Hayaati, Opulent Dubai, Intrude, Florence, Bella))
  // v23: frasco 100ml en Angham)
  // v24: 5 perfumes nuevos (Prive Rose, Odyssey Homme, Mega Man, Tropical Vibe, Qaed Al Fursan))
  // v25: frascos 100ml en Odyssey Mega Man, Mandarin Sky Elixir y Mayar Natural Intense)
  // v26: 11 perfumes nuevos (9pm, Club de Nuit Intense Man, Habik For Men, Hayaati Gold Elixir, Hawas Malibu, Hawas Verde, Kiss, Reflection, The Kingdom For Women, Odyssey Candee, Ajwad))
  // v27: frascos cerrados en Hawas Malibu, Hayaati Gold Elixir, Confidential Private Gold, Your Touch Amber, Qaed Al Fursan y Victoria)
  // v28: Asad Elixir pasa de inspiración Sauvage Elixir a Bottled Absolu (notas y familia corregidas))
  // v29: Club de Nuit Intense Man sin stock)
  // v30: originalPrice de Glacier Bella y Confidential Private Gold alineado al precio de su frasco 100 ml)
  // v31: 3 perfumes nuevos (Angham Second Song, Summit Elixir, Hawas Diva))
  // v32: frascos 100 ml en Dark Door Sport ($60.000) y Your Touch ($65.000); Hayaati Florence sin stock en el decant)
  // v33: Hayaati Florence corregido: decant con stock, frasco cerrado sin stock)
  // v34: Hayaati Gold Elixir sin stock en el frasco cerrado de 100 ml)
  // v35: precios de frascos: Odyssey Mega Man 70k, Philos Pura 60k, Victoria 85k, L'Intrude 65k, Mayar Natural Intense 65k, Angham 80k, Bade'e Al Oud Sublime 80k)
  // v36: nuevo perfume Bade'e Al Oud Honor & Glory (decant 5 ml $7.000))
  // v37: vuelve el stock del frasco 100 ml en Hayaati (black), Hayaati Florence y Hayaati Gold Elixir)
  // v38: precio del frasco en Hayaati (black) y Hayaati Florence: $65.000)
  // v39: frascos 100 ml nuevos en Yara Elixir ($85.000), Hawas Kobra ($90.000), Aquatica ($75.000) y Reflection ($95.000))
  // v40: fechas de alta y votos para ordenar
  // v41: quick-add desbloqueado (flag de sesión) + vidriera nocturna: 78 fotos
  // recomponadas sobre fondo oscuro (scripts/recompose-perfumes.mjs) + asset del
  // hero; URLs con ?v=2 en perfumes.json
  dataVersion: '43',
  instagramHandle: 'atomiza.cba',
  instagramUrl: 'https://instagram.com/atomiza.cba',
  tiktokHandle: 'atomiza.cba',
  tiktokUrl: 'https://www.tiktok.com/@atomiza.cba',
  // Pixeles de publicidad. Dejarlos en '' no carga nada: poné el ID real
  // cuando quieras medir y hacer remarketing con Meta y TikTok.
  metaPixelId: '1463779992251431',
  tiktokPixelId: 'DADI89RC77UC8FLJM5H0',
  // Google Analytics 4. Dejar en '' para no cargar el script.
  gaMeasurementId: 'G-H2H8WDPR0M',
  // Secureprivacy desactivado: usamos banner propio (CookieBanner.astro,
  // español y compacto). Dejar en '' para no cargar el script de terceros.
  secureprivacyScriptId: '',
  // Link directo para dejar una reseña en Google Business. Dejalo en ''
  // hasta tenerlo: el CTA "Dejá tu opinión" de la home solo aparece si
  // está configurado.
  googleReviewsUrl: 'https://g.page/r/CTDxPbtfWpKJEAE/review',
  // Trust strip de la ficha de producto (debajo de los CTAs). La tercera
  // línea se compone con los datos reales de `src/data/resenas.ts`.
  trust: {
    origin: 'Sale de un frasco original y sellado',
    delivery: 'Entrega en mano o Uber en Córdoba Capital',
  },
  whatsappNumber: '5493518752159',
  whatsappUrl: 'https://wa.me/5493518752159',
  whatsappMessage: 'Hola, quiero hacer un pedido',
  phoneDisplay: '54 9 351 875-2159',
  // Modal de pedido: modalidades de entrega que el cliente puede elegir.
  // La clave viaja a `generateOrderText({ delivery })`; `label` es el texto
  // del chip y `message` el de la línea `🚚 Entrega:` del pedido (se separan
  // porque "Retiro en mano" necesita la plaza en el mensaje y no en el chip,
  // que se aprieta en 320 px). Default preseleccionado: `retiro`.
  delivery: {
    retiro: { label: 'Retiro en mano', message: 'Retiro en mano (Córdoba)' },
    uber: { label: 'Envío por Uber', message: 'Envío por Uber' },
  },
  // Modal de pedido: medios de pago que el cliente puede elegir. Mismas
  // reglas que `delivery`. Default preseleccionado: `efectivo`.
  payment: {
    efectivo: { label: 'Efectivo', message: 'Efectivo' },
    transferencia: { label: 'Transferencia', message: 'Transferencia' },
  },
  currency: 'ARS',
  // Localización (Córdoba, Argentina) para SEO local y schema de negocio.
  addressLocality: 'Córdoba Capital',
  addressRegion: 'Córdoba',
  addressCountry: 'AR',
  geo: { latitude: -31.420083, longitude: -64.188776 },
  // Copy del hero de la home. Los perfumes son árabes originales, así que
  // el anclaje de precio va sobre el beneficio real (probar sin comprar el
  // frasco), no sobre un valor inflado que no corresponde.
  hero: {
    eyebrow: 'Decants de 5ml · Córdoba Capital',
    title: 'Probá el perfume',
    titleHighlight: 'antes del frasco',
    subtitle: 'Perfumes árabes originales en decants de 5ml: probalos sobre tu piel unos días y recién ahí decidí si querés el frasco completo.',
    priceNote: 'Decants desde $6.000',
    ctaPrimary: 'Ver catálogo',
    ctaSecondary: 'Descubrí tu perfume',
  },
  // CTA bajo la grilla de la home: `{count}` se reemplaza en build con la
  // cantidad real de perfumes en stock.
  home: {
    viewAll: 'Ver los {count} perfumes en stock →',
  },
  // Banda de cierre de la home (después del FAQ): último paso hacia el
  // catálogo o WhatsApp.
  closing: {
    eyebrow: 'Último paso',
    title: '¿Listo para probar?',
    subtitle: 'Armás el pedido en un minuto y se envía directo por mensaje.',
    ctaCatalog: 'Ver catálogo',
    ctaWhatsapp: 'Escribinos por WhatsApp',
    reassurance: 'Te responde una persona, no un bot',
  },
  storage: {
    cart: 'atomiza-cart',
    perfumes: 'perfumes-data',
    consent: 'atomiza-consent',
    orderForm: 'atomiza-order-form',
    // Flag de sesión: el quick-add auto-abre el drawer solo la primera vez.
    quickAddSeen: 'atomiza-quickadd-seen',
  },
} as const;

/** Resuelve una ruta de asset (ej. "images/…" o "/images/…") contra el base path. */
export function assetUrl(src: string | undefined): string {
  if (!src) return `${site.basePath}images/placeholder.svg`;
  // Solo https:// externo: un `//evil/x` o `javascript:` en datos
  // comprometidos no se trata como externo válido.
  if (/^https?:\/\//i.test(src)) return src;
  return site.basePath + src.replace(/^\//, '');
}
