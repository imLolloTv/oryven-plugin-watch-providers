const WATCH_PROVIDERS_CACHE = new Map();
const WATCH_PROVIDERS_TTL_MS = 6 * 60 * 60 * 1000;

const PROVIDER_URL_MAP = {
  8: (q) => `https://www.netflix.com/search?q=${q}`,
  1796: (q) => `https://www.netflix.com/search?q=${q}`,
  9: (q) => `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`,
  10: (q) => `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`,
  119: (q) => `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`,
  2100: (q) => `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`,
  337: (q) => `https://www.disneyplus.com/search?q=${q}`,
  350: (q) => `https://tv.apple.com/search?term=${q}`,
  2: (q) => `https://tv.apple.com/search?term=${q}`,
  531: (q) => `https://www.paramountplus.com/search/?q=${q}`,
  1853: (q) => `https://www.paramountplus.com/search/?q=${q}`,
  2303: (q) => `https://www.paramountplus.com/search/?q=${q}`,
  39: (q, r) =>
    r === "IT"
      ? `https://www.nowtv.it/ricerca?q=${q}`
      : `https://www.nowtv.com/search?q=${q}`,
  222: (q) => `https://www.raiplay.it/ricerca.html?q=${q}`,
  359: (q) => `https://mediasetinfinity.mediaset.it/search?q=${q}`,
  110: (q) => `https://mediasetinfinity.mediaset.it/search?q=${q}`,
  109: (q) => `https://www.timvision.it/search?q=${q}`,
  29: (q) => `https://www.sky.it/ricerca?q=${q}`,
  283: (q) => `https://www.crunchyroll.com/search?q=${q}`,
  11: (q) => `https://mubi.com/search?query=${q}`,
  35: (q) => `https://www.rakuten.tv/search?q=${q}`,
  40: (q) => `https://it.chili.com/search?q=${q}`,
  3: (q) => `https://play.google.com/store/search?q=${q}&c=movies`,
  192: (q) => `https://www.youtube.com/results?search_query=${q}`,
  1899: (q) => `https://play.max.com/search?q=${q}`,
  384: (q) => `https://play.max.com/search?q=${q}`,
  15: (q) => `https://www.hulu.com/search?q=${q}`,
  386: (q) => `https://www.peacocktv.com/search?q=${q}`,
  538: (q) => `https://watch.plex.tv/search?q=${q}`,
  300: (q) => `https://pluto.tv/search/details/movies/${q}`,
};

function mapProviderList(raw, title, region, fallbackLink) {
  if (!Array.isArray(raw)) return [];
  const cleanTitle = String(title || "").trim();
  return raw.map((p) => {
    const builder = PROVIDER_URL_MAP[p.provider_id];
    const hasDirect = Boolean(builder && cleanTitle);
    return {
      providerId: p.provider_id,
      providerName: p.provider_name,
      logoUrl: p.logo_path ? `https://image.tmdb.org/t/p/w92${p.logo_path}` : null,
      directUrl: hasDirect ? builder(encodeURIComponent(cleanTitle), region) : fallbackLink,
      isDirectLink: hasDirect,
    };
  });
}

/**
 * Oryven Plugin API custom route handler: GET /api/v1/p/oryven-plugin-watch-providers/providers
 * Uses Oryven's mediated ctx.tmdb.get() capability (requires api.routes + tmdb.read permissions).
 */
export async function handler(req, ctx) {
  const rawType = String(req.query?.mediaType ?? "").trim().toLowerCase();
  const mediaType =
    rawType === "tv" || rawType === "tv_show" ? "tv" : rawType === "movie" ? "movie" : null;
  const tmdbId = String(req.query?.tmdbId ?? "").trim();
  const title = String(req.query?.title ?? "").trim();
  const locale = String(req.query?.locale ?? "en").toLowerCase();
  const rawRegion = String(req.query?.region ?? ctx.config?.defaultRegion ?? "")
    .trim()
    .toUpperCase();
  const region = /^[A-Z]{2}$/.test(rawRegion)
    ? rawRegion
    : locale.startsWith("it")
      ? "IT"
      : "US";

  if (!mediaType || !/^\d+$/.test(tmdbId)) {
    return {
      status: 400,
      body: {
        error: {
          code: "VALIDATION_ERROR",
          message: "Valid mediaType ('movie' or 'tv') and numeric tmdbId are required.",
        },
      },
    };
  }

  if (!ctx.tmdb || !ctx.tmdb.isConfigured()) {
    return {
      status: 200,
      body: {
        configured: false,
        region,
        link: null,
        flatrate: [],
        rent: [],
        buy: [],
        availableRegions: [],
      },
    };
  }

  const cacheKey = `${mediaType}:${tmdbId}`;
  const now = Date.now();
  let cached = WATCH_PROVIDERS_CACHE.get(cacheKey);
  if (!cached || cached.expiresAt <= now) {
    try {
      const json = await ctx.tmdb.get(`/${mediaType}/${tmdbId}/watch/providers`);
      if (!json || typeof json !== "object") {
        return {
          status: 200,
          body: {
            configured: true,
            region,
            link: null,
            flatrate: [],
            rent: [],
            buy: [],
            availableRegions: [],
          },
        };
      }
      cached = {
        expiresAt: now + WATCH_PROVIDERS_TTL_MS,
        results: json.results && typeof json.results === "object" ? json.results : {},
      };
      if (WATCH_PROVIDERS_CACHE.size > 1000) {
        WATCH_PROVIDERS_CACHE.clear();
      }
      WATCH_PROVIDERS_CACHE.set(cacheKey, cached);
    } catch {
      return {
        status: 200,
        body: {
          configured: true,
          region,
          link: null,
          flatrate: [],
          rent: [],
          buy: [],
          availableRegions: [],
        },
      };
    }
  }

  const regionData = cached.results[region];
  const fallbackLink = regionData?.link ?? null;
  return {
    status: 200,
    headers: {
      "Cache-Control": "private, max-age=1800",
    },
    body: {
      configured: true,
      region,
      link: fallbackLink,
      flatrate: mapProviderList(regionData?.flatrate, title, region, fallbackLink),
      rent: mapProviderList(regionData?.rent, title, region, fallbackLink),
      buy: mapProviderList(regionData?.buy, title, region, fallbackLink),
      availableRegions: Object.keys(cached.results).sort(),
    },
  };
}

export default handler;
