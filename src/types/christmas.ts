export type TreeThemeId = 'nordic-spruce' | 'frosted-sage' | 'midnight-velvet' | 'snow-pine';
export type TreeStandId = 'terracotta' | 'woven-basket' | 'timber';
export type LightColorId = 'warm-amber' | 'snow-white' | 'festive-multi';
export type LightPatternId = 'steady' | 'twinkle' | 'cascade';
export type TopperId = 'star' | 'north-star' | 'velvet-bow' | 'none';

export type OrnamentKind =
  | 'bauble-crimson'
  | 'bauble-gold'
  | 'bauble-pearl'
  | 'candy-cane'
  | 'gingerbread'
  | 'ribbon-bow'
  | 'brass-bell';

export interface PlacedOrnament {
  id: string;
  kind: OrnamentKind;
  /** Normalized SVG space X (0 to 320) */
  x: number;
  /** Normalized SVG space Y (0 to 400) */
  y: number;
  rotation: number;
}

export interface TreeState {
  tiers: 3 | 4 | 5;
  snowDusted: boolean;
  stand: TreeStandId;
  theme: TreeThemeId;
  lightsOn: boolean;
  lightColor: LightColorId;
  lightPattern: LightPatternId;
  topper: TopperId;
  ornaments: PlacedOrnament[];
}

export interface PhotoMemory {
  id: string;
  /** Leave empty "" to show an explicit placeholder frame until a photo is added. */
  src: string;
  caption: string;
  dateLabel: string;
}

export interface ChristmasTemplateConfig {
  recipientName: string;
  senderName: string;
  occasionLabel: string;
  musicSrc?: string;
  letterHeading: string;
  letterParagraphs: string[];
  closingLine: string;
  photos: PhotoMemory[];
  defaultTree: TreeState;
}
