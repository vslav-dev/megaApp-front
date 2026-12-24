export const FULL_TURN = Math.PI * 2;

export function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

export function easeOut(amount: number): number {
  return 1 - (1 - amount) ** 3;
}

export function randomBetween(min: number, max: number): number {
  return lerp(min, max, Math.random());
}

export function randomItem<T>(items: readonly [T, ...T[]]): T {
  return items[Math.floor(Math.random() * items.length)] ?? items[0];
}

// The item of an endless repetition of the list.
export function cycleItem<T>(items: readonly [T, ...T[]], index: number): T {
  return items[index % items.length] ?? items[0];
}

// The same numbers for the same seed: a drawing keeps its shape every time it is drawn (mulberry32).
export function seededRandom(seed: number): (min: number, max: number) => number {
  let state = seed * 7919 + 13;
  return (min, max) => {
    state = (state + 0x6d2b79f5) | 0;
    let hash = Math.imul(state ^ (state >>> 15), 1 | state);
    hash = (hash + Math.imul(hash ^ (hash >>> 7), 61 | hash)) ^ hash;
    return lerp(min, max, ((hash ^ (hash >>> 14)) >>> 0) / 2 ** 32);
  };
}

// Swings around zero and calms down.
export class Spring {
  public position = 0;
  private velocity = 0;

  public constructor(
    private readonly stiffness: number,
    private readonly damping: number,
  ) {}

  public push(velocity: number): void {
    this.velocity += velocity;
  }

  public step(seconds: number): void {
    this.velocity += (-this.position * this.stiffness - this.velocity * this.damping) * seconds;
    this.position += this.velocity * seconds;
  }
}

export interface Particle {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  lifeSeconds: number;
  gravity?: number;
  drag?: number;
}

const MAX_PARTICLES = 420;

// Short-lived flying bits. Extra is whatever the owner needs to draw one.
export class Particles<Extra extends object = object> {
  private items: { particle: Particle & Extra; ageSeconds: number }[] = [];

  public add(particle: Particle & Extra): void {
    if (this.items.length < MAX_PARTICLES) this.items.push({ particle, ageSeconds: 0 });
  }

  public step(seconds: number): void {
    for (const item of this.items) {
      const { particle } = item;
      const slowdown = Math.exp(-(particle.drag ?? 0) * seconds);
      item.ageSeconds += seconds;
      particle.velocityX *= slowdown;
      particle.velocityY = particle.velocityY * slowdown + (particle.gravity ?? 0) * seconds;
      particle.x += particle.velocityX * seconds;
      particle.y += particle.velocityY * seconds;
    }
    this.items = this.items.filter(({ particle, ageSeconds }) => ageSeconds < particle.lifeSeconds);
  }

  // age: 0 = just born, 1 = gone.
  public forEach(visit: (particle: Particle & Extra, age: number) => void): void {
    for (const { particle, ageSeconds } of this.items) visit(particle, ageSeconds / particle.lifeSeconds);
  }
}
