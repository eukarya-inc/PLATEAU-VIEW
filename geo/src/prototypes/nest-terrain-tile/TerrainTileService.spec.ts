import { createHash } from "crypto";
import { readFileSync, existsSync } from "fs";
import path from "path";
import { type Readable } from "stream";

import { TileCacheService } from "@prototypes/nest-tile-cache";
import axios from "axios";
import sharp from "sharp";

import { TerrainTileService } from "./TerrainTileService";

jest.mock("axios");

// The real helper loads Cesium through a dynamic import that Jest cannot run.
// This reproduces WebMercatorTilingScheme.tileXYToRectangle closely enough for the fixture tiles.
jest.mock("@prototypes/nest-cesium", () => ({
  importCesium: async () => ({
    WebMercatorTilingScheme: class {
      tileXYToRectangle(x: number, y: number, level: number) {
        const n = 2 ** level;
        const lat = (t: number): number => Math.atan(Math.sinh(Math.PI * (1 - (2 * t) / n)));
        return {
          west: (x / n) * 2 * Math.PI - Math.PI,
          north: lat(y),
          width: (2 * Math.PI) / n,
          height: lat(y) - lat(y + 1),
        };
      }
    },
  }),
}));

const FIXTURES = path.join(__dirname, "__fixtures__");

// Fixtures are GSI DEM tiles (https://maps.gsi.go.jp/development/demtile.html).
// Only dem5a exists at level 15 and it has sea gaps, so the level 14 parent fill also runs.
function mockGsi(): void {
  jest.mocked(axios.get).mockImplementation(async (url: string) => {
    const match = url.match(/\/xyz\/(\w+)\/(\d+)\/(\d+)\/(\d+)\.png$/);
    const file = match != null ? path.join(FIXTURES, `${match.slice(1).join("-")}.png`) : undefined;
    if (file == null || !existsSync(file)) {
      throw new Error(`404 ${url}`);
    }
    return { data: readFileSync(file) };
  });
}

async function readAll(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

// SHA-256 of the decoded RGB pixels, recorded with sharp 0.32.6 before the upgrade.
const EXPECTED_PIXELS_SHA256 = "5fa92aca70ef820b894f4da15b18c18bfa206b5d0afac7b74b1f7439d5420ef0";

describe("TerrainTileService", () => {
  const service = new TerrainTileService(
    { path: "terrain" },
    new TileCacheService(undefined, undefined as never),
  );

  beforeEach(() => {
    mockGsi();
  });

  it.each(["png", "webp"] as const)("renders a level 15 tile as %s", async format => {
    const result = await service.renderTile({ x: 29108, y: 12912, level: 15 }, { format });
    expect(result).toBeDefined();
    expect(typeof result).not.toBe("string");

    const encoded = await readAll(result as Readable);
    expect((await sharp(encoded).metadata()).format).toBe(format);
    const { data, info } = await sharp(encoded).raw().toBuffer({ resolveWithObject: true });
    expect(info).toMatchObject({ width: 256, height: 256, channels: 3 });
    expect(createHash("sha256").update(data).digest("hex")).toBe(EXPECTED_PIXELS_SHA256);
  });

  it("returns nothing when no source tile exists", async () => {
    await expect(service.renderTile({ x: 0, y: 0, level: 15 })).resolves.toBeUndefined();
  });
});
