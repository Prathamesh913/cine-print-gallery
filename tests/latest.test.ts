import { describe, it, expect } from "vitest";
import type { Poster } from "../src/lib/posters";
import { LATEST_LIMIT, formatAddedDate, selectLatestPosters } from "../src/lib/latest";

function poster(id: string, createdAt?: string): Poster {
  return {
    id,
    title: id,
    year: 2024,
    artist: "Artist",
    source: "Source",
    sourceUrl: "",
    image: "https://example.com/poster.jpg",
    style: "Minimalist",
    genre: ["Drama"],
    tags: [],
    createdAt,
  };
}

describe("selectLatestPosters", () => {
  it("orders by createdAt descending and caps at the limit", () => {
    const posters = [
      poster("a", "2026-01-01T00:00:00.000Z"),
      poster("c", "2026-03-01T00:00:00.000Z"),
      poster("b", "2026-02-01T00:00:00.000Z"),
    ];
    expect(selectLatestPosters(posters, 2).map((p) => p.id)).toEqual(["c", "b"]);
  });

  it("defaults to the 10 most recent posters", () => {
    const posters = Array.from({ length: 15 }, (_, i) =>
      poster(`p${i}`, new Date(Date.UTC(2026, 0, i + 1)).toISOString()),
    );
    const latest = selectLatestPosters(posters);
    expect(LATEST_LIMIT).toBe(10);
    expect(latest).toHaveLength(10);
    expect(latest[0].id).toBe("p14");
    expect(latest[9].id).toBe("p5");
  });

  it("puts posters without a valid createdAt last", () => {
    const posters = [
      poster("legacy-2"),
      poster("new", "2026-05-01T00:00:00.000Z"),
      poster("legacy-1"),
      poster("bad", "not-a-date"),
    ];
    expect(selectLatestPosters(posters).map((p) => p.id)).toEqual([
      "new",
      "bad",
      "legacy-1",
      "legacy-2",
    ]);
  });
});

describe("formatAddedDate", () => {
  it("formats in UTC and tolerates missing or invalid values", () => {
    expect(formatAddedDate("2026-12-13T23:59:00.000Z")).toBe("Dec 13, 2026");
    expect(formatAddedDate(undefined)).toBeNull();
    expect(formatAddedDate("not-a-date")).toBeNull();
  });
});
