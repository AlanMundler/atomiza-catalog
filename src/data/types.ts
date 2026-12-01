export interface PerfumeSize {
  /** ml del talle: 5 = decant, 90/100 = frasco original. */
  ml: number;
  price: number;
  stock: number;
}

export interface PerfumeNotes {
  top: string[];
  heart: string[];
  base: string[];
}

export interface PerfumeImage {
  src: string;
  alt: string;
}

export interface Perfume {
  id: string;
  slug: string;
  brand: string;
  name: string;
  gender: 'masculino' | 'femenino' | 'unisex';
  olfactoryFamily: string;
  description: string;
  notes: PerfumeNotes;
  images: PerfumeImage[];
  sizes: PerfumeSize[];
  /** Único lector: desempate en utils/quiz.ts (recommendPerfumes). */
  featured: boolean;
  /** Fecha de alta en el catálogo (YYYY-MM-DD). Alimenta el orden "Novedades".
   *  En los 77 perfumes existentes se backfilleó desde git: los que ya estaban
   *  en el primer commit comparten fecha, así que dentro de ese grupo el orden
   *  cae al desempate alfabético. Las altas nuevas llevan la fecha real. */
  addedAt?: string;
  /** Cantidad de votos en Fragrantica. Alimenta el orden "Popularidad". */
  fragranticaVotes?: number;
  /** Precio aproximado del frasco completo original (ARS). Opcional: si existe, se muestra como anclaje en la ficha. */
  originalPrice?: number;
}

export type StockStatus = 'in-stock' | 'low-stock' | 'out-of-stock';

export interface CartItem {
  perfumeId: string;
  size: PerfumeSize;
  quantity: number;
}

export interface CartState {
  items: CartItem[];
}

export type GenderFilter = 'all' | 'masculino' | 'femenino' | 'unisex';