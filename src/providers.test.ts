import { describe, expect, it } from "bun:test";
import {
  buildTmdbWatchProvidersUrl,
  parseWatchProviders,
  resolveProviderDirectUrl,
} from "./providers.ts";

describe("oryven-plugin-watch-providers", () => {
  it("builds TMDB watch provider endpoint URLs", () => {
    expect(buildTmdbWatchProvidersUrl("movie", 693134, "abc123")).toBe(
      "https://api.themoviedb.org/3/movie/693134/watch/providers?api_key=abc123",
    );
    expect(buildTmdbWatchProvidersUrl("tv", 95396, "abc123")).toBe(
      "https://api.themoviedb.org/3/tv/95396/watch/providers?api_key=abc123",
    );
  });

  it("extracts stream, rent, and buy providers with direct links for known platforms", () => {
    const parsed = parseWatchProviders(
      {
        results: {
          IT: {
            link: "https://www.themoviedb.org/tv/95396/watch?locale=IT",
            flatrate: [
              { provider_id: 350, provider_name: "Apple TV+", logo_path: "/apple.jpg" },
              { provider_id: 8, provider_name: "Netflix", logo_path: "/netflix.jpg" },
              { provider_id: 999999, provider_name: "Unknown Local", logo_path: null },
            ],
            rent: [{ provider_id: 2, provider_name: "Apple TV", logo_path: "/atv.jpg" }],
          },
        },
      },
      "it",
      "Severance",
    );
    expect(parsed.region).toBe("IT");
    expect(parsed.stream[0]?.directUrl).toBe("https://tv.apple.com/search?term=Severance");
    expect(parsed.stream[0]?.isDirectLink).toBe(true);
    expect(parsed.stream[1]?.directUrl).toBe("https://www.netflix.com/search?q=Severance");
    expect(parsed.stream[1]?.isDirectLink).toBe(true);
    // Unmapped provider falls back cleanly to TMDB link
    expect(parsed.stream[2]?.directUrl).toBe("https://www.themoviedb.org/tv/95396/watch?locale=IT");
    expect(parsed.stream[2]?.isDirectLink).toBe(false);
    expect(parsed.rent.length).toBe(1);
    expect(parsed.buy.length).toBe(0);
  });

  it("resolves direct URLs for major Italian platforms (Prime, Disney+, Paramount+, NOW, RaiPlay, Mediaset Infinity)", () => {
    const fallback = "https://www.themoviedb.org/movie/1/watch?locale=IT";
    expect(resolveProviderDirectUrl(119, "Dune", "IT", fallback)).toEqual({
      url: "https://www.primevideo.com/search/ref=atv_nb_sr?phrase=Dune",
      isDirectLink: true,
    });
    expect(resolveProviderDirectUrl(337, "Dune", "IT", fallback)).toEqual({
      url: "https://www.disneyplus.com/search?q=Dune",
      isDirectLink: true,
    });
    expect(resolveProviderDirectUrl(531, "Dune", "IT", fallback)).toEqual({
      url: "https://www.paramountplus.com/search/?q=Dune",
      isDirectLink: true,
    });
    expect(resolveProviderDirectUrl(39, "Dune", "IT", fallback)).toEqual({
      url: "https://www.nowtv.it/ricerca?q=Dune",
      isDirectLink: true,
    });
    expect(resolveProviderDirectUrl(222, "Dune", "IT", fallback)).toEqual({
      url: "https://www.raiplay.it/ricerca.html?q=Dune",
      isDirectLink: true,
    });
    expect(resolveProviderDirectUrl(359, "Dune", "IT", fallback)).toEqual({
      url: "https://mediasetinfinity.mediaset.it/search?q=Dune",
      isDirectLink: true,
    });
  });
});
