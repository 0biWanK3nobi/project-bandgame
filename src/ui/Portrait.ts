import { Avatar, Style } from '@dicebear/core';
import openPeepsDefinition from '@dicebear/styles/open-peeps.json';
import { PORTRAITS, type OpenPeepsAppearance } from '../data/types';
import { DEFAULT_OPEN_PEEPS_APPEARANCE } from '../data/appearance';

const openPeepsStyle = new Style(openPeepsDefinition);

// Open Peeps defaults to a small mask probability; force it off for every musician portrait.
export const OPEN_PEEPS_MASK_PROBABILITY = 0;

export function renderOpenPeepsPortrait(appearance: OpenPeepsAppearance = DEFAULT_OPEN_PEEPS_APPEARANCE, label = 'Retrato do músico'): string {
  const avatar = new Avatar(openPeepsStyle, {
    seed: appearance.seed, size: 256, title: label,
    headVariant: appearance.headVariant, headProbability: 100,
    expressionVariant: appearance.expressionVariant, expressionProbability: 100,
    facialHairVariant: appearance.facialHairVariant ? [appearance.facialHairVariant] : [],
    facialHairProbability: appearance.facialHairProbability,
    accessoriesVariant: appearance.accessoriesVariant ? [appearance.accessoriesVariant] : [],
    accessoriesProbability: appearance.accessoriesProbability,
    skinColor: [appearance.skinColor], clothingColor: [appearance.clothingColor],
    backgroundColor: [appearance.backgroundColor], backgroundColorOrder: 'fixed',
    maskProbability: OPEN_PEEPS_MASK_PROBABILITY
  } as never);
  return avatar.toString();
}

const OPEN_PEEPS_ATLAS_URL = new URL('../assets/open-peeps-bust-atlas.png', import.meta.url).href;
const OPEN_PEEPS_IDS = ['peep-84', 'peep-86', 'peep-101', 'peep-105', 'peep-53', 'peep-29'];

const DESIGNS = [
  { skin: '#c98762', hair: '#28211f', style: 'long', jacket: '#754b3e', accent: '#d49a68' },
  { skin: '#9b654c', hair: '#171b20', style: 'short', jacket: '#344e62', accent: '#8ba5b4' },
  { skin: '#e0b28e', hair: '#5a4734', style: 'curl', jacket: '#53634d', accent: '#a9b68a' },
  { skin: '#bd806c', hair: '#30243a', style: 'fringe', jacket: '#594665', accent: '#b69ac4' },
  { skin: '#e3c7a3', hair: '#a18a62', style: 'bob', jacket: '#746c58', accent: '#d2c29a' },
  { skin: '#8f594d', hair: '#20191d', style: 'shaved', jacket: '#713b45', accent: '#d27d83' }
] as const;

let portraitSequence = 0;

function escapeAttribute(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character] ?? character);
}

export function renderPortrait(id: string, className = '', label = 'Retrato do músico', appearance?: OpenPeepsAppearance): string {
  if (appearance) {
    const safeClassName = className.replace(/[^a-zA-Z0-9 _-]/g, '');
    return renderOpenPeepsPortrait(appearance, label).replace('<svg ', `<svg class="portrait-art ${safeClassName}" role="img" aria-label="${label.replace(/[&<>"']/g, '')}" `);
  }
  const index = Math.max(0, PORTRAITS.findIndex((portrait) => portrait.id === id));
  const portrait = PORTRAITS[index];
  const design = DESIGNS[index];
  const safeClassName = className.replace(/[^a-zA-Z0-9 _-]/g, '');
  const safeLabel = escapeAttribute(label);
  const openPeepsIndex = OPEN_PEEPS_IDS.indexOf(id);
  if (openPeepsIndex >= 0) {
    return `<span class="portrait-art ${safeClassName} open-peeps-portrait" role="img" aria-label="${safeLabel}" style="background-image:url('${OPEN_PEEPS_ATLAS_URL}');background-position:${openPeepsIndex * 20}% center;background-color:${portrait.color}"></span>`;
  }
  const gradientId = `portrait-${portrait.id}-${++portraitSequence}`;

  const hair = design.style === 'shaved'
    ? '<path d="M34 48 Q34 15 64 14 Q94 15 94 48 L91 39 Q83 26 64 27 Q45 26 37 40Z"/>'
    : design.style === 'curl'
      ? '<path d="M34 52 Q25 17 51 17 Q62 7 77 18 Q101 16 94 52 L87 40 Q83 29 73 29 Q62 35 53 28 Q42 31 40 44Z"/><g opacity=".8"><circle cx="39" cy="26" r="7"/><circle cx="52" cy="18" r="8"/><circle cx="70" cy="17" r="8"/><circle cx="86" cy="25" r="8"/></g>'
      : design.style === 'long'
        ? '<path d="M32 54 Q27 12 64 13 Q102 13 96 57 L91 103 L78 91 L80 39 Q64 25 47 39 L48 92 L35 105Z"/>'
        : design.style === 'bob'
          ? '<path d="M31 57 Q27 12 64 13 Q102 13 97 58 L91 85 L81 90 L80 40 Q64 25 47 40 L46 90 L36 82Z"/>'
          : '<path d="M34 52 Q30 14 64 13 Q99 13 95 54 L86 43 Q73 35 62 39 Q49 35 40 47Z"/>';

  return `<svg class="portrait-art ${safeClassName}" viewBox="0 0 128 144" role="img" aria-label="${safeLabel}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${gradientId}-bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${portrait.color}"/><stop offset="1" stop-color="#171b22"/></linearGradient>
      <linearGradient id="${gradientId}-light" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    </defs>
    <rect width="128" height="144" fill="url(#${gradientId}-bg)"/>
    <circle cx="101" cy="25" r="35" fill="${design.accent}" opacity=".22"/>
    <path d="M0 120 L128 85 L128 144 L0 144Z" fill="#080b10" opacity=".35"/>
    <path d="M17 144 Q21 103 49 98 L79 98 Q108 105 112 144Z" fill="${design.jacket}"/>
    <path d="M48 97 L64 115 L80 97 L76 144 L52 144Z" fill="#171b20" opacity=".7"/>
    <path d="M52 89 L76 89 L79 106 Q64 120 49 106Z" fill="${design.skin}"/>
    <ellipse cx="64" cy="59" rx="28" ry="36" fill="${design.skin}"/>
    <path d="M38 62 Q34 40 48 32 Q64 22 82 34 Q94 43 90 64 Q84 48 78 46 Q61 53 43 45Z" fill="${design.hair}"/>
    ${hair}
    <path d="M49 61 Q54 58 58 61 M70 61 Q75 58 79 61" fill="none" stroke="#332722" stroke-width="2" stroke-linecap="round"/>
    <circle cx="55" cy="65" r="2" fill="#211b1a"/><circle cx="74" cy="65" r="2" fill="#211b1a"/>
    <path d="M64 67 L61 78 L66 79 M57 87 Q64 91 72 86" fill="none" stroke="#754d42" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M18 144 Q22 117 41 108 L53 144 M110 144 Q105 117 87 108 L76 144" fill="none" stroke="${design.accent}" stroke-opacity=".45" stroke-width="2"/>
    <path d="M0 0 H128 V144 H0Z" fill="url(#${gradientId}-light)"/>
    <path d="M7 7 H121 V137 H7Z" fill="none" stroke="#fff" stroke-opacity=".16"/>
  </svg>`;
}
