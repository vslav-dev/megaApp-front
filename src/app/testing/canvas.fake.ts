// jsdom has no 2D canvas. This one draws nothing and remembers the calls.
export interface FakeBrush {
  brush: CanvasRenderingContext2D;
  calls: { method: string; args: unknown[] }[];
}

const GRADIENT = { addColorStop: (): void => undefined };

export function createFakeBrush(): FakeBrush {
  const calls: FakeBrush['calls'] = [];
  const state: Record<string, unknown> = { globalAlpha: 1 };
  const brush = new Proxy(state, {
    get: (target, name: string) => {
      if (name in target) return target[name];
      return (...args: unknown[]) => {
        calls.push({ method: name, args });
        return name.endsWith('Gradient') ? GRADIENT : undefined;
      };
    },
  });
  return { brush: brush as unknown as CanvasRenderingContext2D, calls };
}

export function stubCanvas(): void {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => createFakeBrush().brush);
}
