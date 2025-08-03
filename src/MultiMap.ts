export class MultiMap<K, V> {
  private map: Map<K, V[]>;
  constructor() {
    this.map = new Map<K, V[]>();
  }

  add(key: K, val: V) {
    const currVals = this.map.get(key) ?? [];
    if (!currVals.includes(val)) {
      this.map.set(key, [...currVals, val]);
    }
  }

  get(key: K) {
    return this.map.get(key) ?? [];
  }

  entries() {
    return this.map.entries();
  }
}
