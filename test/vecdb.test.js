import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { VectorDB, cosineSimilarity, euclideanDistance } from '../src/index.js';

const approx = (a, b) => Math.abs(a - b) < 0.01;

describe('Similarity functions', () => {
  it('should compute cosine similarity', () => {
    assert.ok(approx(cosineSimilarity([1, 0], [1, 0]), 1));
    assert.ok(approx(cosineSimilarity([1, 0], [0, 1]), 0));
    assert.ok(approx(cosineSimilarity([1, 0], [-1, 0]), -1));
  });
  it('should compute euclidean distance', () => {
    assert.ok(approx(euclideanDistance([0, 0], [3, 4]), 5));
  });
});

describe('VectorDB', () => {
  it('should insert and get', () => {
    const db = new VectorDB({ dimensions: 3 });
    const id = db.insert([1, 2, 3], { label: 'test' });
    const result = db.get(id);
    assert.deepEqual(result.vector, [1, 2, 3]);
    assert.equal(result.metadata.label, 'test');
  });

  it('should search by cosine similarity', () => {
    const db = new VectorDB({ dimensions: 3 });
    db.insert([1, 0, 0], { label: 'x-axis' });
    db.insert([0, 1, 0], { label: 'y-axis' });
    db.insert([0, 0, 1], { label: 'z-axis' });
    db.insert([0.9, 0.1, 0], { label: 'near-x' });

    const results = db.search([1, 0, 0], 2);
    assert.equal(results[0].metadata.label, 'x-axis');
    assert.equal(results[1].metadata.label, 'near-x');
  });

  it('should filter results', () => {
    const db = new VectorDB({ dimensions: 2 });
    db.insert([1, 0], { category: 'A' });
    db.insert([0.9, 0.1], { category: 'B' });
    db.insert([0.8, 0.2], { category: 'A' });

    const results = db.search([1, 0], 10, (m) => m.category === 'A');
    assert.equal(results.length, 2);
    assert.ok(results.every(r => r.metadata.category === 'A'));
  });

  it('should delete vectors', () => {
    const db = new VectorDB({ dimensions: 2 });
    const id = db.insert([1, 0]);
    assert.equal(db.size, 1);
    db.delete(id);
    assert.equal(db.size, 0);
  });

  it('should batch insert', () => {
    const db = new VectorDB({ dimensions: 2 });
    const ids = db.insertMany([
      { vector: [1, 0], metadata: { label: 'a' } },
      { vector: [0, 1], metadata: { label: 'b' } },
    ]);
    assert.equal(ids.length, 2);
    assert.equal(db.size, 2);
  });

  it('should reject wrong dimensions', () => {
    const db = new VectorDB({ dimensions: 3 });
    assert.throws(() => db.insert([1, 2]));
  });

  it('should use euclidean metric', () => {
    const db = new VectorDB({ dimensions: 2, metric: 'euclidean' });
    db.insert([0, 0], { label: 'origin' });
    db.insert([10, 10], { label: 'far' });
    db.insert([1, 1], { label: 'close' });
    const results = db.search([0, 0], 1);
    assert.equal(results[0].metadata.label, 'origin');
  });
});
