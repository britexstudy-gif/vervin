export interface DiagramHandle {
  play: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  destroy: () => void;
  T: number;
}

export interface DiagramModule {
  mount: (el: HTMLElement, spec: Record<string, unknown>, opts?: { iconBase?: string }) => DiagramHandle;
  auto: (root?: Document | HTMLElement) => DiagramHandle[];
}

declare const dg: DiagramModule;
export default dg;
