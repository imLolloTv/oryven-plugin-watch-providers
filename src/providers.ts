export interface WatchProviderItem {
  providerId: number;
  providerName: string;
  logoUrl: string | null;
}

export interface RegionalWatchProviders {
  region: string;
  link: string | null;
  stream: WatchProviderItem[];
  rent: WatchProviderItem[];
  buy: WatchProviderItem[];
}

export const SUPPORTED_REGIONS = ["IT", "US", "GB", "DE", "FR", "ES", "CA", "JP"] as const;

export function buildTmdbWatchProvidersUrl(
  mediaType: "movie" | "tv",
  tmdbId: number,
  apiKey: string,
): string {
  const path = mediaType === "movie" ? "movie" : "tv";
  return `https://api.themoviedb.org/3/${path}/${tmdbId}/watch/providers?api_key=${encodeURIComponent(apiKey)}`;
}

interface RawProvider {
  provider_id: number;
  provider_name: string;
  logo_path?: string | null;
}

interface RawRegionBlock {
  link?: string;
  flatrate?: RawProvider[];
  rent?: RawProvider[];
  buy?: RawProvider[];
}

function mapProviders(list?: RawProvider[]): WatchProviderItem[] {
  if (!Array.isArray(list)) return [];
  return list.map((p) => ({
    providerId: p.provider_id,
    providerName: p.provider_name,
    logoUrl: p.logo_path ? `https://image.tmdb.org/t/p/w92${p.logo_path}` : null,
  }));
}

export function parseWatchProviders(
  payload: { results?: Record<string, RawRegionBlock> },
  region: string,
): RegionalWatchProviders {
  const code = region.trim().toUpperCase() || "IT";
  const block = payload.results?.[code];
  return {
    region: code,
    link: block?.link ?? null,
    stream: mapProviders(block?.flatrate),
    rent: mapProviders(block?.rent),
    buy: mapProviders(block?.buy),
  };
}
