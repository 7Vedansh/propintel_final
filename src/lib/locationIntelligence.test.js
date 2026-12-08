import test from 'node:test';
import assert from 'node:assert/strict';
import { extractHyperlocalContext, busAccessPoints } from './locationIntelligence.js';

test('bus points handle distance boundaries and missing evidence', () => {
  for (const [distance, expected] of [[0, 3], [500, 3], [501, 1], [1000, 1], [1001, 0], [null, 0], [undefined, 0], [NaN, 0], [Infinity, 0], [-1, 0]]) {
    assert.equal(busAccessPoints(distance), expected);
  }
});

test('transport subtypes have distinct labels and only metro contributes to metro distance', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ elements: [
    { id: 1, lat: 19, lon: 73.001, tags: { name: 'Hub', highway: 'bus_stop' } },
    { id: 2, lat: 19, lon: 73.002, tags: { name: 'Hub', aeroway: 'aerodrome' } },
    { id: 3, lat: 19, lon: 73.003, tags: { name: 'Hub', railway: 'station', station: 'subway' } },
    { id: 4, lat: 19, lon: 73.004, tags: { name: 'Hub', railway: 'station' } },
  ] }) }));
  const result = await extractHyperlocalContext(19, 73);
  assert.deepEqual(result.pois.map(p => p.subtype), ['bus', 'airport', 'metro', 'rail']);
  assert.equal(result.pois[2].typeLabel, 'Metro station');
  assert.equal(result.summary.metroDistance, result.pois[2].distance);
  assert.equal(result.summary.busDistance, result.pois[0].distance);
  assert.match(result.pois[0].impact.label, /\+3 infrastructure points/);
});

test('uses backend amenities and preserves zero coordinates while rejecting invalid markers', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    assert.ok(options.signal instanceof AbortSignal);
    calls++;
    assert.match(_url, /\/api\/location\/amenities\?/);
    return { ok: true, json: async () => ({ elements: [
      { id: 1, lat: 0, lon: 0, tags: { amenity: 'school', name: 'School' } },
      { id: 2, center: { lat: 0.001, lon: 0.001 }, tags: { amenity: 'hospital' } },
      { id: 3, tags: { amenity: 'bank' } },
    ] }) };
  });
  const result = await extractHyperlocalContext(0, 0);
  assert.equal(calls, 1);
  assert.equal(result.status, 'ready');
  assert.equal(result.pois.length, 2);
  assert.equal(result.pois[0].distance, 0);
});

test('distinguishes provider failures from a successful empty search', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false }));
  assert.equal((await extractHyperlocalContext(19, 73)).status, 'unavailable');
  globalThis.fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({ elements: [] }) }));
  assert.equal((await extractHyperlocalContext(19, 73)).status, 'ready');
});

test('rejects incomplete responses instead of treating them as empty results', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => {
    calls++;
    return { elements: [], remark: 'runtime error: Query timed out' };
  } }));
  assert.equal((await extractHyperlocalContext(19, 73)).status, 'unavailable');
  assert.equal(calls, 1);
});
