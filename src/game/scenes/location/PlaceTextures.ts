/**
 * The large pictures painted for one place: its terrain, waves, skies and light. Each
 * place claims the ones it uses as it is built; once it is built, those that neither it
 * nor the place before it uses are let go, so memory stays about the same from the
 * first chapter to the last (phones have little to spare) and stepping back through an
 * exit still finds everything ready. Anything let go is painted again if needed.
 */
export class PlaceTextures {
  /** For each texture, the places that use it. */
  private readonly users = new Map<string, Set<string>>();
  /** The places most recently built, the current one first. */
  private places: string[] = [];

  private readonly keep: number;

  constructor(keep = 2) {
    this.keep = keep;
  }

  /** A place is being built: what is claimed from now on, it uses. */
  enter(place: string): void {
    this.places = [place, ...this.places.filter((other) => other !== place)].slice(0, this.keep);
  }

  /** The place being built uses this texture (painted now or earlier). */
  claim(key: string): void {
    const place = this.places[0];
    if (place === undefined) return;
    let users = this.users.get(key);
    if (!users) {
      users = new Set();
      this.users.set(key, users);
    }
    users.add(place);
  }

  /** The textures no recent place uses, to remove: forgotten here. */
  release(): string[] {
    const released: string[] = [];
    for (const [key, users] of this.users) {
      if (this.places.some((place) => users.has(place))) continue;
      this.users.delete(key);
      released.push(key);
    }
    return released;
  }

  /** How many textures are kept for recent places (for tests and the dev overlay). */
  get size(): number {
    return this.users.size;
  }
}
