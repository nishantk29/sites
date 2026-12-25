// Types for a site written in TypeScript (Reelmap). The comments are in glass.js.
type RGB = [number, number, number];
type Source = HTMLElement | [HTMLElement, HTMLImageElement | HTMLCanvasElement];
export function mountGlass(options: {
  sources?: () => Iterable<Source>; under?: () => (Element | [number, number])[]; gem?: boolean; round?: number | [number, number]; caps?: number; net?: number; lens?: number; frame?: number;
  metal?: RGB | (() => RGB); tube?: () => RGB; tint: (scrollY: number) => [number, number, number, number]; height?: number;
}): { ask(): void; measure(): void } | null;
export function night(): boolean;
export function above(canvas: HTMLCanvasElement, foot: Element): void;
export function sheet(canvas: HTMLCanvasElement, frag: string, names: string[]): {
  gl: WebGLRenderingContext; U: Record<string, WebGLUniformLocation | null>; picture(c: HTMLCanvasElement): void; draw(): void;
} | null;
export function solidChoice(menu: Element): void;
