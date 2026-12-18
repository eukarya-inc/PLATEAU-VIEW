import { createHash } from "crypto";
import { readFileSync } from "fs";
import path from "path";
import { type Readable } from "stream";

import { TileCacheService } from "@prototypes/nest-tile-cache";
import { type TileFormat } from "@prototypes/type-helpers";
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

// Fixtures are GSI DEM tiles (https://maps.gsi.go.jp/development/demtile.html), keyed by request path.
// Only dem5a exists at level 15 and it has sea gaps, so the level 14 parent fill also runs.
const GSI_FIXTURES: Record<string, string> = {
  "dem5a_png/15/29108/12912": "dem5a_png-15-29108-12912.png",
  "dem5a_png/14/14554/6456": "dem5a_png-14-14554-6456.png",
  "dem_png/14/14554/6456": "dem_png-14-14554-6456.png",
};

function mockGsi(overrides: Record<string, string> = {}): void {
  const fixtures = { ...GSI_FIXTURES, ...overrides };
  jest.mocked(axios.get).mockImplementation(async (url: string) => {
    const key = url.match(/\/xyz\/(.+)\.png$/)?.[1];
    const file = key != null ? fixtures[key] : undefined;
    if (file == null) {
      throw new Error(`404 ${url}`);
    }
    return { data: readFileSync(path.join(FIXTURES, file)) };
  });
}

async function readAll(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function renderPixelsSha256(
  service: TerrainTileService,
  format: TileFormat,
): Promise<string> {
  const result = await service.renderTile({ x: 29108, y: 12912, level: 15 }, { format });
  expect(result).toBeDefined();
  expect(typeof result).not.toBe("string");

  const encoded = await readAll(result as Readable);
  expect((await sharp(encoded).metadata()).format).toBe(format);
  const { data, info } = await sharp(encoded).raw().toBuffer({ resolveWithObject: true });
  expect(info).toMatchObject({ width: 256, height: 256, channels: 3 });
  return createHash("sha256").update(data).digest("hex");
}

// SHA-256 of the decoded RGB pixels, recorded with sharp 0.32.6.
const EXPECTED_PIXELS_SHA256 = "5fa92aca70ef820b894f4da15b18c18bfa206b5d0afac7b74b1f7439d5420ef0";
const EXPECTED_PARENT_FILL_PIXELS_SHA256 =
  "7e97f0e912d9346cd6480bb9f35a047e8ce2a44bed34496509c3d3e38aef3d51";

describe("TerrainTileService", () => {
  const service = new TerrainTileService(
    { path: "terrain" },
    new TileCacheService(undefined, undefined as never),
  );

  it.each(["png", "webp"] as const)("renders a level 15 tile as %s", async format => {
    mockGsi();
    expect(await renderPixelsSha256(service, format)).toBe(EXPECTED_PIXELS_SHA256);
  });

  // An all no-data level 15 tile makes every pixel come from the upscaled parent.
  it.each(["png", "webp"] as const)("fills a level 15 tile from its parent as %s", async format => {
    mockGsi({ "dem5a_png/15/29108/12912": "nodata.png" });
    expect(await renderPixelsSha256(service, format)).toBe(EXPECTED_PARENT_FILL_PIXELS_SHA256);
  });

  it("returns nothing when no source tile exists", async () => {
    mockGsi();
    await expect(service.renderTile({ x: 0, y: 0, level: 15 })).resolves.toBeUndefined();
  });
});
