import type {
  LightColorId,
  OrnamentKind,
  TopperId,
  TreeStandId,
  TreeThemeId,
} from '../../types/christmas';

export interface TreeThemeSpec {
  id: TreeThemeId;
  label: string;
  needlesDark: string;
  needlesMid: string;
  needlesHighlight: string;
  stageTintLight: string;
  stageTintDark: string;
}

export const TREE_THEMES: Record<TreeThemeId, TreeThemeSpec> = {
  'nordic-spruce': {
    id: 'nordic-spruce',
    label: 'Nordic Spruce',
    needlesDark: '#163B2C',
    needlesMid: '#1F4D3A',
    needlesHighlight: '#2D6A50',
    stageTintLight: '#F3EDE2',
    stageTintDark: '#171B18',
  },
  'frosted-sage': {
    id: 'frosted-sage',
    label: 'Frosted Sage',
    needlesDark: '#2E4C43',
    needlesMid: '#43695D',
    needlesHighlight: '#5F877A',
    stageTintLight: '#EDF2EE',
    stageTintDark: '#1A1E1B',
  },
  'midnight-velvet': {
    id: 'midnight-velvet',
    label: 'Midnight Pine',
    needlesDark: '#11241E',
    needlesMid: '#19342B',
    needlesHighlight: '#274C40',
    stageTintLight: '#EAE4DA',
    stageTintDark: '#131614',
  },
  'snow-pine': {
    id: 'snow-pine',
    label: 'Alpine Cedar',
    needlesDark: '#214434',
    needlesMid: '#2E5B46',
    needlesHighlight: '#477A62',
    stageTintLight: '#F1EFEA',
    stageTintDark: '#191C19',
  },
};

export const ORNAMENT_CATALOG: Array<{
  kind: OrnamentKind;
  label: string;
}> = [
  { kind: 'bauble-crimson', label: 'Berry' },
  { kind: 'bauble-gold', label: 'Emas' },
  { kind: 'bauble-pearl', label: 'Mutiara' },
  { kind: 'candy-cane', label: 'Candy Cane' },
  { kind: 'gingerbread', label: 'Cookie' },
  { kind: 'ribbon-bow', label: 'Pita' },
  { kind: 'brass-bell', label: 'Lonceng' },
];

export const TOPPER_CATALOG: Array<{ id: TopperId; label: string }> = [
  { id: 'star', label: 'Bintang Emas' },
  { id: 'north-star', label: 'North Star' },
  { id: 'velvet-bow', label: 'Pita Puncak' },
  { id: 'none', label: 'Polos' },
];

export const STAND_CATALOG: Array<{ id: TreeStandId; label: string }> = [
  { id: 'terracotta', label: 'Pot Terakota' },
  { id: 'woven-basket', label: 'Keranjang Anyam' },
  { id: 'timber', label: 'Kaki Kayu' },
];

export const LIGHT_COLOR_PALETTES: Record<
  LightColorId,
  { label: string; bulbs: string[]; glow: string }
> = {
  'warm-amber': {
    label: 'Warm Amber',
    bulbs: ['#FFD57E', '#FFC14D', '#FFE8B0'],
    glow: 'rgba(255, 200, 92, 0.58)',
  },
  'snow-white': {
    label: 'Snow White',
    bulbs: ['#FFFFFF', '#F3EFE6', '#FFF8E7'],
    glow: 'rgba(255, 250, 236, 0.55)',
  },
  'festive-multi': {
    label: 'Festive Trio',
    bulbs: ['#E65C63', '#F5C451', '#6BC490'],
    glow: 'rgba(245, 196, 81, 0.45)',
  },
};

export interface TierShape {
  topY: number;
  bottomY: number;
  halfWidth: number;
}

export function getTierShapes(tierCount: 3 | 4 | 5): TierShape[] {
  if (tierCount === 3) {
    return [
      { topY: 72, bottomY: 165, halfWidth: 56 },
      { topY: 135, bottomY: 238, halfWidth: 88 },
      { topY: 205, bottomY: 314, halfWidth: 118 },
    ];
  }
  if (tierCount === 5) {
    return [
      { topY: 56, bottomY: 122, halfWidth: 40 },
      { topY: 100, bottomY: 170, halfWidth: 62 },
      { topY: 146, bottomY: 220, halfWidth: 84 },
      { topY: 194, bottomY: 272, halfWidth: 106 },
      { topY: 242, bottomY: 318, halfWidth: 126 },
    ];
  }
  return [
    { topY: 62, bottomY: 140, halfWidth: 46 },
    { topY: 116, bottomY: 200, halfWidth: 72 },
    { topY: 172, bottomY: 260, halfWidth: 98 },
    { topY: 226, bottomY: 316, halfWidth: 124 },
  ];
}

export interface BranchAnchor {
  id: string;
  x: number;
  y: number;
}

export function getBranchAnchors(tierCount: 3 | 4 | 5): BranchAnchor[] {
  const tiers = getTierShapes(tierCount);
  const anchors: BranchAnchor[] = [];

  tiers.forEach((tier, tierIndex) => {
    const midY = tier.topY + (tier.bottomY - tier.topY) * 0.62;
    const spread = tier.halfWidth * 0.56;
    if (tierIndex === 0) {
      anchors.push({ id: `a-${tierIndex}-c`, x: 160, y: midY });
      return;
    }
    const cols = tierIndex + 1;
    for (let i = 0; i < cols; i += 1) {
      const ratio = cols === 1 ? 0 : (i / (cols - 1)) * 2 - 1;
      anchors.push({
        id: `a-${tierIndex}-${i}`,
        x: Math.round(160 + ratio * spread),
        y: Math.round(midY + (i % 2 === 0 ? -4 : 6)),
      });
    }
  });

  return anchors;
}

/** Clamps a dragged ornament position inside the foliage cone so it never floats off-tree. */
export function clampToTreeBounds(
  x: number,
  y: number,
  tierCount: 3 | 4 | 5,
): { x: number; y: number } {
  const topLimit = tierCount === 5 ? 72 : tierCount === 3 ? 88 : 78;
  const bottomLimit = 308;
  const clampedY = Math.max(topLimit, Math.min(bottomLimit, y));
  const progress = (clampedY - topLimit) / (bottomLimit - topLimit);
  const maxHalfWidth = 22 + progress * 94;
  const clampedX = Math.max(160 - maxHalfWidth, Math.min(160 + maxHalfWidth, x));
  return { x: Math.round(clampedX), y: Math.round(clampedY) };
}

export function OrnamentGraphic({
  kind,
  size = 28,
}: {
  kind: OrnamentKind;
  size?: number;
}) {
  switch (kind) {
    case 'bauble-crimson':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="13" y="3" width="6" height="4" rx="1.2" fill="#C89B3C" />
          <circle cx="16" cy="18" r="10" fill="#B8333A" />
          <path d="M11 14C12 11.5 14.5 10.5 17 11" stroke="#F7B7BA" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8.5 19.5C11 22 21 22 23.5 19.5" stroke="#8A2026" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'bauble-gold':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="13" y="3" width="6" height="4" rx="1.2" fill="#8C6214" />
          <circle cx="16" cy="18" r="10" fill="#DDA94B" />
          <circle cx="13" cy="14" r="2.6" fill="#FFF3D1" fillOpacity="0.65" />
          <path d="M16 10V26M9.5 18H22.5" stroke="#A6741D" strokeWidth="1.1" strokeOpacity="0.5" />
        </svg>
      );
    case 'bauble-pearl':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="13" y="3" width="6" height="4" rx="1.2" fill="#C89B3C" />
          <circle cx="16" cy="18" r="9.5" fill="#F6F1E7" stroke="#D5C8B4" strokeWidth="1.2" />
          <circle cx="13" cy="14" r="2.8" fill="#FFFFFF" />
        </svg>
      );
    case 'candy-cane':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path
            d="M12 27V11.5C12 8.2 14.5 6 17.5 6C20.5 6 22.5 8.2 22.5 11"
            stroke="#FFFDF9"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path
            d="M12 27V11.5C12 8.2 14.5 6 17.5 6C20.5 6 22.5 8.2 22.5 11"
            stroke="#B8333A"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray="3.5 4.5"
          />
        </svg>
      );
    case 'gingerbread':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="9" r="4.5" fill="#A66534" />
          <path
            d="M9 15H23M16 13.5V22M16 22L12 28M16 22L20 28"
            stroke="#A66534"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14.5" cy="8.5" r="0.8" fill="#FFFDF9" />
          <circle cx="17.5" cy="8.5" r="0.8" fill="#FFFDF9" />
          <circle cx="16" cy="16.5" r="1.1" fill="#B8333A" />
          <circle cx="16" cy="20" r="1.1" fill="#FFFDF9" />
        </svg>
      );
    case 'ribbon-bow':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path
            d="M15 15L7 10C5.5 12.5 5.5 17.5 7 20L15 15Z"
            fill="#B8333A"
          />
          <path
            d="M17 15L25 10C26.5 12.5 26.5 17.5 25 20L17 15Z"
            fill="#B8333A"
          />
          <path d="M14.5 16.5L11 26M17.5 16.5L21 26" stroke="#96242A" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="16" cy="15" r="2.6" fill="#D94B52" />
        </svg>
      );
    case 'brass-bell':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path
            d="M16 5C11.5 5 9.5 8.5 9.5 13V18.5L7 22H25L22.5 18.5V13C22.5 8.5 20.5 5 16 5Z"
            fill="#D8A742"
          />
          <circle cx="16" cy="24" r="2.3" fill="#8C6214" />
          <path d="M12.5 11C12.5 9.2 13.8 8 15.5 7.5" stroke="#FFF4D4" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export function TopperGraphic({
  topper,
  lightsOn,
}: {
  topper: TopperId;
  lightsOn: boolean;
}) {
  if (topper === 'none') return null;

  const glowFilter = lightsOn ? 'drop-shadow(0 0 10px rgba(240, 196, 86, 0.72))' : undefined;

  if (topper === 'star') {
    return (
      <g transform="translate(160, 44)" style={{ filter: glowFilter }}>
        <path
          d="M0 -20L5.2 -6.5L19.5 -6L8.2 3.2L12.2 17L0 9.2L-12.2 17L-8.2 3.2L-19.5 -6L-5.2 -6.5L0 -20Z"
          fill="#E5B94C"
          stroke="#9E7119"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="0" r="3.5" fill="#FFF7DE" />
      </g>
    );
  }

  if (topper === 'north-star') {
    return (
      <g transform="translate(160, 42)" style={{ filter: glowFilter }}>
        <path
          d="M0 -24L4.2 -4.2L24 0L4.2 4.2L0 24L-4.2 4.2L-24 0L-4.2 -4.2L0 -24Z"
          fill="#F4E3B2"
          stroke="#B8862D"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="0" r="4.5" fill="#FFFDF9" />
      </g>
    );
  }

  return (
    <g transform="translate(160, 48)">
      <path d="M-2 -1L-18 -11C-21 -5 -21 4 -17 9L-2 1Z" fill="#B8333A" />
      <path d="M2 -1L18 -11C21 -5 21 4 17 9L2 1Z" fill="#B8333A" />
      <path d="M-3 2L-10 22M3 2L10 22" stroke="#8C1E24" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="0" cy="0" r="4.5" fill="#D94B52" />
    </g>
  );
}

export function StandGraphic({ stand }: { stand: TreeStandId }) {
  if (stand === 'terracotta') {
    return (
      <g>
        <rect x="146" y="310" width="28" height="24" fill="#5E402B" />
        <path d="M120 330H200L190 374H130L120 330Z" fill="#B65B3F" />
        <rect x="115" y="324" width="90" height="10" rx="4" fill="#C96D4F" />
      </g>
    );
  }
  if (stand === 'woven-basket') {
    return (
      <g>
        <rect x="146" y="310" width="28" height="24" fill="#5E402B" />
        <rect x="122" y="328" width="76" height="44" rx="10" fill="#B78C56" />
        <path
          d="M126 340H194M126 352H194M126 364H194M140 330V370M160 330V370M180 330V370"
          stroke="#8D6435"
          strokeWidth="2"
          strokeOpacity="0.65"
        />
      </g>
    );
  }
  return (
    <g>
      <rect x="147" y="308" width="26" height="46" rx="3" fill="#684730" />
      <path d="M160 342L122 372M160 342L198 372M160 344V374" stroke="#7A5338" strokeWidth="8" strokeLinecap="round" />
    </g>
  );
}
