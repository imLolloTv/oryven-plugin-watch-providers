import { describe, expect, it } from "bun:test";
import { buildTmdbWatchProvidersUrl, parseWatchProviders } from "./providers.ts";

describe("oryven-plugin-watch-providers", () => {
  it("builds TMDB watch provider endpoint URLs", () => {
    expect(buildTmdbWatchProvidersUrl("movie", 693134, "abc123")).toBe(
      "https://api.themoviedb.org/3/movie/693134/watch/providers?api_key=abc123",
    );
    expect(buildTmdbWatchProvidersUrl("tv", 95396, "abc123")).toBe(
      "https://api.themoviedb.org/3/tv/95396/watch/providers?api_key=abc123",
    );
  });

  it("extracts stream, rent, and buy providers for the selected region", () => {
    const parsed = parseWatchProviders(
      {
        results: {
          IT: {
            link: "https://www.themoviedb.org/tv/95396/watch?locale=IT",
            flatrate: [{ provider_id: 350, provider_name: "Apple TV+", logo_path: "/apple.jpg" }],
            rent: [{ provider_id: 2, provider_name: "Apple TV", logo_path: "/atv.jpg" }],
          },
        },
      },
      "it",
    );
    expect(parsed.region).toBe("IT");
    expect(parsed.stream[0]?.providerName).toBe("Apple TV+");
    expect(parsed.stream[0]?.logoUrl).toBe("https://image.tmdb.org/t/p/w92/apple.jpg");
    expect(parsed.rent.length).toBe(1);
    expect(parsed.buy.length).toBe(0);
  });
});
