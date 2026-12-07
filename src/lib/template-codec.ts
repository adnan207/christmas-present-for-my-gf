import { christmasConfig } from '../config/christmas.config';
import type { ChristmasTemplateConfig, TreeState } from '../types/christmas';

const TREE_STORAGE_KEY = 'christmas_keepsake_tree_v1';
const CONFIG_STORAGE_KEY = 'christmas_keepsake_custom_v1';

interface ShareablePayload {
  r?: string; // recipientName
  s?: string; // senderName
  h?: string; // letterHeading
  p?: string[]; // letterParagraphs
  c?: string; // closingLine
  t?: Partial<TreeState>;
}

function encodeUtf8Base64(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeUtf8Base64(token: string): string {
  const normalized = token.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildShareUrl(config: ChristmasTemplateConfig, tree: TreeState): string {
  const payload: ShareablePayload = {
    r: config.recipientName,
    s: config.senderName,
    h: config.letterHeading,
    p: config.letterParagraphs,
    c: config.closingLine,
    t: tree,
  };
  const encoded = encodeUtf8Base64(JSON.stringify(payload));
  const url = new URL(window.location.href);
  url.searchParams.set('gift', encoded);
  return url.toString();
}

export function loadInitialState(): {
  config: ChristmasTemplateConfig;
  tree: TreeState;
  fromShareLink: boolean;
} {
  if (typeof window === 'undefined') {
    return { config: christmasConfig, tree: christmasConfig.defaultTree, fromShareLink: false };
  }

  const params = new URLSearchParams(window.location.search);
  const giftToken = params.get('gift');

  if (giftToken) {
    try {
      const parsed = JSON.parse(decodeUtf8Base64(giftToken)) as ShareablePayload;
      const mergedConfig: ChristmasTemplateConfig = {
        ...christmasConfig,
        recipientName: parsed.r?.trim() || christmasConfig.recipientName,
        senderName: parsed.s?.trim() || christmasConfig.senderName,
        letterHeading: parsed.h?.trim() || christmasConfig.letterHeading,
        letterParagraphs:
          Array.isArray(parsed.p) && parsed.p.length > 0
            ? parsed.p
            : christmasConfig.letterParagraphs,
        closingLine: parsed.c?.trim() || christmasConfig.closingLine,
      };
      const mergedTree: TreeState = {
        ...christmasConfig.defaultTree,
        ...(parsed.t || {}),
        ornaments: Array.isArray(parsed.t?.ornaments)
          ? parsed.t.ornaments
          : christmasConfig.defaultTree.ornaments,
      };
      return { config: mergedConfig, tree: mergedTree, fromShareLink: true };
    } catch {
      // Malformed share token falls back cleanly to default config.
    }
  }

  let savedConfig = christmasConfig;
  try {
    const rawConfig = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (rawConfig) {
      const parsed = JSON.parse(rawConfig) as Partial<ChristmasTemplateConfig>;
      savedConfig = {
        ...christmasConfig,
        ...parsed,
        photos: Array.isArray(parsed.photos) ? parsed.photos : christmasConfig.photos,
        letterParagraphs: Array.isArray(parsed.letterParagraphs)
          ? parsed.letterParagraphs
          : christmasConfig.letterParagraphs,
      };
    }
  } catch {
    savedConfig = christmasConfig;
  }

  let savedTree = savedConfig.defaultTree;
  try {
    const rawTree = localStorage.getItem(TREE_STORAGE_KEY);
    if (rawTree) {
      const parsedTree = JSON.parse(rawTree) as Partial<TreeState>;
      savedTree = {
        ...christmasConfig.defaultTree,
        ...parsedTree,
        ornaments: Array.isArray(parsedTree.ornaments)
          ? parsedTree.ornaments
          : christmasConfig.defaultTree.ornaments,
      };
    }
  } catch {
    savedTree = savedConfig.defaultTree;
  }

  return { config: savedConfig, tree: savedTree, fromShareLink: false };
}

export function saveTreeLocally(tree: TreeState): void {
  try {
    localStorage.setItem(TREE_STORAGE_KEY, JSON.stringify(tree));
  } catch {
    // Ignore quota errors cleanly.
  }
}

export function saveConfigLocally(config: ChristmasTemplateConfig): void {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore quota errors cleanly.
  }
}

export function clearLocalDrafts(): void {
  try {
    localStorage.removeItem(TREE_STORAGE_KEY);
    localStorage.removeItem(CONFIG_STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
}
