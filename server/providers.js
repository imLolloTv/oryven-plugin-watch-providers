const WATCH_PROVIDERS_CACHE = new Map();
const WATCH_PROVIDERS_TTL_MS = 6 * 60 * 60 * 1000;

function mapProviderList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((p) => ({
    providerId: p.provider_id,
    providerName: p.provider_name,
    logoUrl: p.logo_path ? `https://image.tmdb.org/t/p/w92${p.logo_path}` : null,
  }));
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
  return {
    status: 200,
    headers: {
      "Cache-Control": "private, max-age=1800",
    },
    body: {
      configured: true,
      region,
      link: regionData?.link ?? null,
      flatrate: mapProviderList(regionData?.flatrate),
      rent: mapProviderList(regionData?.rent),
      buy: mapProviderList(regionData?.buy),
      availableRegions: Object.keys(cached.results).sort(),
    },
  };
}

export default handler;
