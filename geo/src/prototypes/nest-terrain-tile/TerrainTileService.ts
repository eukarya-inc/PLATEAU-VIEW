import { type Readable } from "stream";

import { type Rectangle } from "@cesium/engine";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { importCesium } from "@prototypes/nest-cesium";
import { TileCacheService, type RenderTileOptions } from "@prototypes/nest-tile-cache";
import { type Coordinates } from "@prototypes/type-helpers";
import axios from "axios";
import sharp from "sharp";
import invariant from "tiny-invariant";

import { TERRAIN_TILE_MODULE_OPTIONS } from "./constants";
import { TerrainTileModuleOptions } from "./interfaces/TerrainTileModuleOptions";

function isNotNullish<T>(value: T | null | undefined): value is T {
  return value != null;
}

function readValue(bytes: Uint8ClampedArray, byteOffset: number): number {
  return (bytes[byteOffset] << 16) | (bytes[byteOffset + 1] << 8) | bytes[byteOffset + 2];
}

function writeValue(value: number, bytes: Uint8ClampedArray, byteOffset: number): void {
  bytes[byteOffset] = (value >> 16) & 0xff;
  bytes[byteOffset + 1] = (value >> 8) & 0xff;
  bytes[byteOffset + 2] = value & 0xff;
}

// DEM data is encoded as signed integer, but I prefer unsigned value so that it
// can be packed to RGB and linearly interpolated. Handle N/A as zero, as they
// are mostly the sea.
// https://maps.gsi.go.jp/development/demtile.html
function writePackedValue(value: number, bytes: Uint8ClampedArray, byteOffset: number): void {
  const rgb =
    value > 0x800000 ? value - 0x800001 : value !== 0x800000 ? 0x7ffffe + value : 0x7fffff;
  writeValue(rgb, bytes, byteOffset);
}

function getParent(coords: Coordinates): Coordinates {
  const divisor = 2 ** coords.level;
  const x = coords.x / divisor;
  const y = coords.y / divisor;
  const level = coords.level - 1;
  const scale = 2 ** level;
  return {
    x: Math.floor(x * scale),
    y: Math.floor(y * scale),
    level,
  };
}

async function getRectangle(coords: Coordinates): Promise<Rectangle> {
  const cesium = await importCesium();
  const tilingScheme = new cesium.WebMercatorTilingScheme();
  return tilingScheme.tileXYToRectangle(coords.x, coords.y, coords.level);
}

// Wraps single-band uint32 pixels in an uncompressed little-endian TIFF.
// sharp treats raw input deeper than 8 bits as grey16 and clamps it, while a TIFF loads as b-w and keeps all 32 bits.
function encodeUint32Tiff(values: Uint32Array, width: number, height: number): Buffer {
  const byteCount = width * height * 4;
  // [tag, type (3 = SHORT, 4 = LONG), value]
  const entries: Array<[number, 3 | 4, number]> = [
    [256, 4, width], // ImageWidth
    [257, 4, height], // ImageLength
    [258, 3, 32], // BitsPerSample
    [259, 3, 1], // Compression: none
    [262, 3, 1], // PhotometricInterpretation: BlackIsZero
    [273, 4, 0], // StripOffsets, filled below
    [277, 3, 1], // SamplesPerPixel
    [278, 4, height], // RowsPerStrip
    [279, 4, byteCount], // StripByteCounts
    [339, 3, 1], // SampleFormat: unsigned integer
  ];
  const dataOffset = 8 + 2 + entries.length * 12 + 4;
  const tiff = Buffer.alloc(dataOffset + byteCount);
  tiff.write("II", 0);
  tiff.writeUInt16LE(42, 2);
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(entries.length, 8);
  entries.forEach(([tag, type, value], index) => {
    const offset = 10 + index * 12;
    tiff.writeUInt16LE(tag, offset);
    tiff.writeUInt16LE(type, offset + 2);
    tiff.writeUInt32LE(1, offset + 4);
    const fieldValue = tag === 273 ? dataOffset : value;
    if (type === 3) {
      tiff.writeUInt16LE(fieldValue, offset + 8);
    } else {
      tiff.writeUInt32LE(fieldValue, offset + 8);
    }
  });
  tiff.writeUInt32LE(0, dataOffset - 4);
  for (let index = 0; index < values.length; ++index) {
    tiff.writeUInt32LE(values[index], dataOffset + index * 4);
  }
  return tiff;
}

async function upscalePackedBytes(bytes: Uint8ClampedArray): Promise<Uint32Array> {
  const packedValues = new Uint32Array(256 * 256);
  for (let byteOffset = 0, index = 0; byteOffset < bytes.length; byteOffset += 3, ++index) {
    packedValues[index] = readValue(bytes, byteOffset);
  }
  const resized = await sharp(encodeUint32Tiff(packedValues, 256, 256))
    .extractChannel(0)
    .resize({
      width: 512,
      height: 512,
    })
    .raw({ depth: "uint" })
    .toBuffer();
  return new Uint32Array(resized.buffer, resized.byteOffset, resized.byteLength / 4);
}

function readParentValue(
  parentPackedValues: Uint32Array,
  parentRect: Rectangle,
  rect: Rectangle,
  offset: number,
): number {
  invariant(parentPackedValues.length === 512 * 512);
  invariant(offset % 3 === 0 && offset < 256 * 256 * 3);
  const x = (rect.west - parentRect.west) / parentRect.width;
  const y = (parentRect.north - rect.north) / parentRect.height;
  const index = offset / 3;
  const offsetX = (index % 256) / 512;
  const offsetY = Math.floor(index / 256) / 512;
  const pixelX = Math.floor((x + offsetX) * 512);
  const pixelY = Math.floor((y + offsetY) * 512);
  return parentPackedValues[pixelY * 512 + pixelX];
}

@Injectable()
export class TerrainTileService {
  private readonly logger = new Logger(TerrainTileService.name);
  private readonly byteLength = 256 * 256 * 3;

  constructor(
    @Inject(TERRAIN_TILE_MODULE_OPTIONS)
    private readonly options: TerrainTileModuleOptions,
    private readonly cacheService: TileCacheService,
  ) {}

  private async requestBuffers({ x, y, level }: Coordinates): Promise<Buffer[]> {
    const formats = ["dem5a_png", "dem5b_png", "dem5c_png", "dem_png"];
    const requests = await Promise.allSettled(
      formats.map(
        async format =>
          await axios.get<ArrayBuffer>(
            `https://cyberjapandata.gsi.go.jp/xyz/${format}/${level}/${x}/${y}.png`,
            { responseType: "arraybuffer" },
          ),
      ),
    );
    return (
      await Promise.all(
        requests.map(async result => {
          if (result.status === "rejected") {
            return;
          }
          const buffer = await sharp(result.value.data).raw().toBuffer();
          if (buffer.byteLength < this.byteLength) {
            this.logger.error(
              `Insufficient byte length. Expected ${this.byteLength} but got ${buffer.byteLength}.`,
            );
            return;
          }
          return buffer;
        }),
      )
    ).filter(isNotNullish);
  }

  private async requestTile(coords: Coordinates): Promise<Buffer | undefined> {
    const buffers = await this.requestBuffers(coords);
    if (buffers.length === 0) {
      return;
    }

    let parentCache:
      | {
          parentPackedValues: Uint32Array | false;
          parentRect: Rectangle;
          rect: Rectangle;
        }
      | undefined;

    const byteArrays = buffers.map(buffer => new Uint8ClampedArray(buffer.buffer));
    const result = new Uint8ClampedArray(this.byteLength);
    for (let byteOffset = 0; byteOffset < this.byteLength; byteOffset += 3) {
      let value = 0x800000;
      for (const bytes of byteArrays) {
        const nextValue = readValue(bytes, byteOffset);
        if (nextValue !== 0x800000) {
          value = nextValue;
          break;
        }
      }
      if (value === 0x800000 && coords.level === 15) {
        if (parentCache == null) {
          const parentCoords = getParent(coords);
          const [parentPackedBytes, parentRect, rect] = await Promise.all([
            this.requestTile(parentCoords).then(buffer =>
              buffer != null ? new Uint8ClampedArray(buffer.buffer) : undefined,
            ),
            getRectangle(parentCoords),
            getRectangle(coords),
          ]);
          parentCache = {
            parentPackedValues:
              parentPackedBytes != null ? await upscalePackedBytes(parentPackedBytes) : false,
            parentRect,
            rect,
          };
        }
        const { parentPackedValues, parentRect, rect } = parentCache;
        if (parentPackedValues !== false) {
          const parentValue = readParentValue(parentPackedValues, parentRect, rect, byteOffset);
          writeValue(parentValue, result, byteOffset);
          continue;
        }
      }
      writePackedValue(value, result, byteOffset);
    }
    return Buffer.from(result.buffer);
  }

  async renderTile(
    coords: Coordinates,
    options?: RenderTileOptions,
  ): Promise<Readable | string | undefined> {
    if (coords.level > 15) {
      return;
    }
    const [cache, discarded] = await Promise.all([
      this.cacheService.findOne(this.options.path, coords, options),
      this.cacheService.isDiscarded(this.options.path, coords),
    ]);
    if (cache != null || discarded) {
      return cache;
    }
    const result = await this.requestTile(coords);
    if (result == null) {
      await this.cacheService.discardOne(this.options.path, coords);
      return;
    }

    const image = sharp(result, {
      raw: {
        width: 256,
        height: 256,
        channels: 3,
      },
    });

    return await this.cacheService.createOne(image, this.options.path, coords, options);
  }
}
