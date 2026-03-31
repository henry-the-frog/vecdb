// vecdb.js — Vector database with similarity search

export function dotProduct(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

export function magnitude(v) { return Math.sqrt(dotProduct(v, v)); }

export function cosineSimilarity(a, b) {
  const dot = dotProduct(a, b);
  const magA = magnitude(a), magB = magnitude(b);
  return magA && magB ? dot / (magA * magB) : 0;
}

export function euclideanDistance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return Math.sqrt(sum);
}

export class VectorDB {
  constructor({ dimensions, metric = 'cosine' } = {}) {
    this.dimensions = dimensions;
    this.metric = metric;
    this._vectors = new Map(); // id → { vector, metadata }
    this._nextId = 0;
  }

  // Insert a vector with optional metadata
  insert(vector, metadata = {}) {
    if (this.dimensions && vector.length !== this.dimensions) {
      throw new Error(`Expected ${this.dimensions} dimensions, got ${vector.length}`);
    }
    if (!this.dimensions) this.dimensions = vector.length;
    const id = metadata.id ?? this._nextId++;
    this._vectors.set(id, { vector: Float64Array.from(vector), metadata });
    return id;
  }

  // Get vector by id
  get(id) {
    const entry = this._vectors.get(id);
    return entry ? { id, vector: [...entry.vector], metadata: entry.metadata } : null;
  }

  // Delete vector
  delete(id) { return this._vectors.delete(id); }

  get size() { return this._vectors.size; }

  // K-nearest neighbors (brute force)
  search(query, k = 5, filter = null) {
    const results = [];

    for (const [id, { vector, metadata }] of this._vectors) {
      if (filter && !filter(metadata)) continue;

      let score;
      if (this.metric === 'cosine') {
        score = cosineSimilarity(query, vector);
      } else {
        score = -euclideanDistance(query, vector); // Negate so higher = closer
      }

      results.push({ id, score, metadata });
    }

    results.sort((a, b) => b.score - a.score);
    return results.slice(0, k);
  }

  // Batch insert
  insertMany(items) {
    return items.map(({ vector, metadata }) => this.insert(vector, metadata));
  }

  // Get all vectors matching a filter
  filter(predicate) {
    const results = [];
    for (const [id, { vector, metadata }] of this._vectors) {
      if (predicate(metadata)) results.push({ id, vector: [...vector], metadata });
    }
    return results;
  }
}
