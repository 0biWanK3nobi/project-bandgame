import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const cityMap = JSON.parse(readFileSync(new URL('../public/maps/career-city.json', import.meta.url), 'utf8')) as {
  orientation: string; width: number; height: number; tilewidth: number; tileheight: number;
  tilesets: Array<{ name: string; image: string; columns: number; tilecount: number }>;
  layers: Array<{ name: string; type: string; objects?: Array<{ properties?: Array<{ name: string; value: string }> }> }>;
};

describe('career city Tiled map', () => {
  it('uses an orthogonal 16px grid and the verified Kenney atlas', () => {
    expect(cityMap.orientation).toBe('orthogonal');
    expect(cityMap.tilewidth).toBe(16);
    expect(cityMap.tileheight).toBe(16);
    expect(cityMap.width).toBe(64);
    expect(cityMap.height).toBe(40);
    expect(cityMap.tilesets[0]).toMatchObject({ name: 'RPG Urban Pack', columns: 27, tilecount: 486 });
    expect(cityMap.tilesets[0].image).toContain('rpg-urban-pack/Tilemap/tilemap_packed.png');
  });

  it('keeps the six career POIs synchronized with the existing selector', () => {
    const poiLayer = cityMap.layers.find(layer => layer.name === 'career-pois');
    expect(poiLayer?.type).toBe('objectgroup');
    const ids = poiLayer?.objects?.map(object => object.properties?.find(property => property.name === 'placeId')?.value);
    expect(ids).toEqual(['home', 'music-shop', 'rehearsal', 'venue', 'studio', 'record-store']);
  });

  it('defines ground and collision layers for later gameplay expansion', () => {
    expect(cityMap.layers.map(layer => layer.name)).toEqual(['ground', 'collision', 'career-pois']);
  });
});
