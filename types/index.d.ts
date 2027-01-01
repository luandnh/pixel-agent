/**
 * Hand-written type declarations for Pixel Agent (zero runtime dependencies).
 * Mirrors src/pixel-agent.js, src/modular-engine.js, src/exporter.js and src/palette.js.
 */

export type SkinKey = 'porcelain' | 'fair' | 'warm' | 'golden' | 'tan' | 'bronze' | 'deep';
export type HairId = 'messy' | 'neat' | 'spiky' | 'bob' | 'long' | 'parted' | 'ponytail' | 'curly';
export type OutfitId = 'hoodie' | 'sweater' | 'jacket' | 'shirt' | 'overalls' | 'labcoat' | 'robe';
export type EyeId = 'classic' | 'sparkle' | 'calm' | 'focused' | 'cheerful';
export type FaceAccId = 'none' | 'glasses' | 'round-glasses' | 'shades' | 'bandaid';
export type HeadgearId = 'none' | 'headphones' | 'straw-hat' | 'cap' | 'beanie' | 'crown' | 'halo' | 'cat-ears';
export type HeldItemId = 'none' | 'book' | 'badge' | 'coffee' | 'wand' | 'sprout';
export type AgentState =
  | 'idle'
  | 'walk-right'
  | 'walk-left'
  | 'working'
  | 'thinking'
  | 'celebrate'
  | 'alert'
  | 'error'
  | 'sleeping';
/** Aliases accepted by `resolveStateAnim` (e.g. legacy `walking` -> `walk-right`). */
export type AgentStateAlias = 'walking' | 'walk' | 'walk_right' | 'walk_left' | 'work' | 'think' | 'sleep' | 'idle_blink';

export interface AgentConfig {
  skin: SkinKey;
  hair: HairId;
  hairColor: string;
  eyes: EyeId;
  irisColor: string;
  outfit: OutfitId;
  outfitColor: string;
  pantsColor: string;
  shoesColor: string;
  faceAcc: FaceAccId;
  headgear: HeadgearId;
  heldItem: HeldItemId;
}

export interface AgentPreset {
  id: string;
  name: string;
  role: string;
  config: AgentConfig;
}

export interface EngineOptions {
  config?: Partial<AgentConfig>;
  state?: AgentState | AgentStateAlias | (string & {});
  /** Integer pixel scale factor, clamped to 1..32. Default 5. */
  scale?: number;
  fpsMultiplier?: number;
  visibleLayers?: Partial<Record<LayerId, boolean>> | null;
  showShadow?: boolean;
  showFx?: boolean;
  paused?: boolean;
  respectReducedMotion?: boolean;
}

export type LayerId =
  | 'shadow'
  | 'backHair'
  | 'legs'
  | 'body'
  | 'outfit'
  | 'head'
  | 'face'
  | 'frontHair'
  | 'faceAcc'
  | 'headgear'
  | 'heldItem'
  | 'fx';

export interface StateAnimation {
  frames: string[];
  fps: number;
}

export declare const GRID_W: 24;
export declare const GRID_H: 28;
export declare const HEADROOM: 18;
export declare const CANVAS_W: 24;
export declare const CANVAS_H: 46;
export declare const MAX_SCALE: 32;
export declare const LAYER_DEFS: ReadonlyArray<{ id: LayerId; label: string }>;
export declare const DEFAULT_CONFIG: AgentConfig;
export declare const PRESET_CHARACTERS: Record<string, AgentPreset>;
export declare const CANONICAL_POSES: string[];
export declare const STATE_ANIMATIONS: Record<AgentState, StateAnimation>;
export declare const STATE_ALIASES: Record<AgentStateAlias, AgentState>;

export declare function generateAgentFromSeed(seed: string): AgentConfig;
export declare function resolveStateAnim(state: string): {
  state: AgentState;
  anim: StateAnimation;
  known: boolean;
};
export declare function renderModularAgent(
  ctx: CanvasRenderingContext2D,
  options: EngineOptions & { oy?: number },
  pose?: string,
  tick?: number
): void;
export declare function renderIsolatedLayer(
  ctx: CanvasRenderingContext2D,
  layerId: LayerId,
  config: Partial<AgentConfig>,
  pose?: string,
  state?: string,
  tick?: number
): void;

export type CaptureScope = 'state' | 'sheet' | 'single';

export declare class PixelAgentEngine {
  constructor(canvas: HTMLCanvasElement, options?: EngineOptions);
  options: Required<Omit<EngineOptions, 'config'>> & { config: AgentConfig };
  readonly scale: number;
  setOptions(partial: EngineOptions): void;
  getResolvedState(): AgentState;
  getCurrentAnim(): StateAnimation;
  getCurrentPose(): string;
  shouldAnimate(): boolean;
  drawNow(): void;
  captureFrames(scope?: CaptureScope): HTMLCanvasElement[];
  start(): void;
  stop(): void;
  destroy(): void;
}

export declare class PixelAgentElement extends HTMLElement {
  constructor();
  readonly engine: PixelAgentEngine | null;
  setState(state: AgentState | AgentStateAlias, bubble?: string): void;
  setVisibleLayers(map: Partial<Record<LayerId, boolean>> | null): void;
}

export declare function normalizeHex(hex: string, fallback?: string): string;
export declare function makeHueShiftedRamp(
  hex: string,
  options?: { outlineDarkness?: number }
): Readonly<{ h: string; l: string; m: string; d: string; o: string }>;
export declare function hashString(input: string): number;
export declare function seededRandom(seed: string): () => number;

export interface RgbaFrame extends Uint8ClampedArray {}
export interface QuantizedGif {
  palette: [number, number, number][];
  colorTableBits: number;
  indexedFrames: Uint8Array[];
  uniqueColors: number;
}

export declare const GIF_MAX_COLORS: 255;
export declare function quantizeFrames(frames: RgbaFrame[]): QuantizedGif;
export declare function encodeAnimatedGIFBytes(
  frames: RgbaFrame[],
  width: number,
  height: number,
  fps?: number
): Uint8Array;
export declare function exportAnimatedGIF(
  frameCanvases: HTMLCanvasElement[],
  fps?: number,
  filename?: string,
  scale?: number
): { width: number; height: number; frames: number } | undefined;
export declare function exportSpriteSheetPNG(
  frameCanvases: HTMLCanvasElement[],
  filename?: string,
  scale?: number
): Promise<{ width: number; height: number; frameWidth: number; frameHeight: number } | undefined>;
export declare function canvasToPixelSVG(canvas: HTMLCanvasElement, displayScale?: number): string;
export declare function exportPixelSVG(
  canvas: HTMLCanvasElement,
  filename?: string,
  displayScale?: number
): string;
export declare function exportMetadataJSON(meta: unknown, filename?: string): void;
export declare function triggerDownload(blob: Blob, filename: string): void;
