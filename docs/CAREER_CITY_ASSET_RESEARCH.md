# Career City Map — Asset Research

Research date: 2026-12-02

## Recommended production asset set

### 1. Kenney — Tiny City (primary candidate)
- Source: https://kenney.nl/assets/tiny-city
- Mirror / pack information: https://opengameart.org/content/tiny-city
- Contents: 130+ separate PNG sprites and tilemaps, with and without margins.
- Tile size: 16×16.
- License: CC0 1.0. Commercial use and modification are permitted; attribution is not required.
- Best use: city ground, streets, small buildings, street props and modular neighborhood construction.
- Fit: strongest starting point for a compact city map with a coherent pixel-art language.

### 2. Kenney — RPG Urban Pack (secondary / expansion)
- Source: https://kenney.nl/assets/rpg-urban-pack
- Mirror: https://opengameart.org/content/rpg-urban-pack
- Contents: 480+ urban tiles, roads, buildings, vehicles, details and animated four-direction characters.
- Tile size: 16×16.
- License: CC0 1.0.
- Best use: richer street dressing, traffic, extra buildings and NPCs.
- Fit: useful when the city expands beyond the initial map.

### 3. Kenney — Tiny Town (environmental supplement)
- Source: https://kenney.nl/assets/tiny-town
- Contents: 130+ town tiles, roads, houses, trees, fences and characters.
- Tile size: 16×16.
- License: CC0 1.0.
- Best use: parks, residential edges and softer neighborhood transitions.

## Engine integration

The project uses Phaser 4.1.0. Phaser Tilemaps support orthogonal, isometric, hexagonal and staggered maps. A Tiled JSON map can be loaded with its tileset images and rendered in separate layers. Tilemap layers provide camera culling, which is useful as the city grows.

Official references:
- https://phaser.io/oss/docs/api-documentation/class/tilemaps-tilemap
- https://phaser.io/oss/docs/api-documentation/class/tilemaps-tilemaplayer
- https://www.mapeditor.org/

## Proposed layer stack

1. Base terrain / district ground
2. Roads, sidewalks and crossings
3. Building footprints and roofs
4. Parks, trees and street props
5. Venue-specific landmarks
6. Interactive pins and route overlay
7. UI labels, district names and discovery panel

## Visual direction

Use one coherent 16×16 or 32×32 pixel-art family for the actual city map. Keep the existing dark editorial UI as a framing layer: charcoal panels, muted warm highlights, readable location labels and restrained animation. Avoid mixing unrelated asset packs with incompatible outlines, palette sizes or perspective.

## Import and provenance status

The sources and licenses have been researched and documented. The binary asset archives have not yet been vendored into this repository; the map polish in this branch uses original SVG/CSS cartography so the build does not depend on a remote CDN or an unverified third-party file. Import the official Kenney archive into `public/assets/city/kenney-tiny-city/` after downloading and checking the included license file. Keep the source URL and license alongside the imported files.
