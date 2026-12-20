export interface WatchProviderItem {
  providerId: number;
  providerName: string;
  logoUrl: string | null;
  directUrl: string | null;
  isDirectLink: boolean;
}

export interface RegionalWatchProviders {
  region: string;
  link: string | null;
  stream: WatchProviderItem[];
  rent: WatchProviderItem[];
  buy: WatchProviderItem[];
}

export const SUPPORTED_REGIONS = ["IT", "US", "GB", "DE", "FR", "ES", "CA", "JP"] as const;

type ProviderUrlBuilder = (encodedTitle: string, region: string) => string;

/**
 * Extensible map of TMDB provider_id -> direct platform search/title URL builders.
 * Falls back to TMDB's JustWatch link for unmapped providers.
 */
export const PROVIDER_URL_MAP: Record<number, ProviderUrlBuilder> = {
  // Netflix & Netflix Basic with Ads
  8: (q) => `https://www.netflix.com/search?q=${q}`,
  1796: (q) => `https://www.netflix.com/search?q=${q}`,
  // Amazon Prime Video / Amazon Video
  9: (q) => `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`,
  10: (q) => `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`,
  119: (q) => `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`,
  2100: (q) => `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`,
  // Disney+
  337: (q) => `https://www.disneyplus.com/search?q=${q}`,
  // Apple TV+ & Apple TV
  350: (q) => `https://tv.apple.com/search?term=${q}`,
  2: (q) => `https://tv.apple.com/search?term=${q}`,
  // Paramount+
  531: (q) => `https://www.paramountplus.com/search/?q=${q}`,
  1853: (q) => `https://www.paramountplus.com/search/?q=${q}`,
  2303: (q) => `https://www.paramountplus.com/search/?q=${q}`,
  // NOW (Italy & UK)
  39: (q, r) =>
    r === "IT"
      ? `https://www.nowtv.it/ricerca?q=${q}`
      : `https://www.nowtv.com/search?q=${q}`,
  // RaiPlay
  222: (q) => `https://www.raiplay.it/ricerca.html?q=${q}`,
  // Mediaset Infinity / Infinity+
  359: (q) => `https://mediasetinfinity.mediaset.it/search?q=${q}`,
  110: (q) => `https://mediasetinfinity.mediaset.it/search?q=${q}`,
  // TIMVISION
  109: (q) => `https://www.timvision.it/search?q=${q}`,
  // Sky Go
  29: (q) => `https://www.sky.it/ricerca?q=${q}`,
  // Crunchyroll
  283: (q) => `https://www.crunchyroll.com/search?q=${q}`,
  // MUBI
  11: (q) => `https://mubi.com/search?query=${q}`,
  // Rakuten TV
  35: (q) => `https://www.rakuten.tv/search?q=${q}`,
  // Chili
  40: (q) => `https://it.chili.com/search?q=${q}`,
  // Google Play Movies / YouTube
  3: (q) => `https://play.google.com/store/search?q=${q}&c=movies`,
  192: (q) => `https://www.youtube.com/results?search_query=${q}`,
  // Max / HBO
  1899: (q) => `https://play.max.com/search?q=${q}`,
  384: (q) => `https://play.max.com/search?q=${q}`,
  // Hulu / Peacock / Plex / Pluto TV
  15: (q) => `https://www.hulu.com/search?q=${q}`,
  386: (q) => `https://www.peacocktv.com/search?q=${q}`,
  538: (q) => `https://watch.plex.tv/search?q=${q}`,
  300: (q) => `https://pluto.tv/search/details/movies/${q}`,
};

export function resolveProviderDirectUrl(
  providerId: number,
  title: string | undefined,
  region: string,
  fallbackLink: string | null,
): { url: string | null; isDirectLink: boolean } {
  const builder = PROVIDER_URL_MAP[providerId];
  const cleanTitle = (title ?? "").trim();
  if (builder && cleanTitle) {
    return {
      url: builder(encodeURIComponent(cleanTitle), region.trim().toUpperCase() || "IT"),
      isDirectLink: true,
    };
  }
  return { url: fallbackLink, isDirectLink: false };
}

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

function mapProviders(
  list: RawProvider[] | undefined,
  title: string | undefined,
  region: string,
  fallbackLink: string | null,
): WatchProviderItem[] {
  if (!Array.isArray(list)) return [];
  return list.map((p) => {
    const resolved = resolveProviderDirectUrl(p.provider_id, title, region, fallbackLink);
    return {
      providerId: p.provider_id,
      providerName: p.provider_name,
      logoUrl: p.logo_path ? `https://image.tmdb.org/t/p/w92${p.logo_path}` : null,
      directUrl: resolved.url,
      isDirectLink: resolved.isDirectLink,
    };
  });
}

export function parseWatchProviders(
  payload: { results?: Record<string, RawRegionBlock> },
  region: string,
  title?: string,
): RegionalWatchProviders {
  const code = region.trim().toUpperCase() || "IT";
  const block = payload.results?.[code];
  const link = block?.link ?? null;
  return {
    region: code,
    link,
    stream: mapProviders(block?.flatrate, title, code, link),
    rent: mapProviders(block?.rent, title, code, link),
    buy: mapProviders(block?.buy, title, code, link),
  };
}
