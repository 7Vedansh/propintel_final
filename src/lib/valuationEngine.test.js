import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canonicalizePropertyInput,
  validatePropertyRecord,
  runValuation,
} from './valuationEngine.js';

test('canonicalizes legacy field names into one schema', () => {
  const record = canonicalizePropertyInput({
    propertyType: 'flat',
    propertySubtype: '2bhk',
    sqft: '850',
    areaUnit: 'sqft',
    floor_number: 8,
    total_floors: 12,
    age: '7',
    cityTier: 1,
  });

  assert.equal(record.type, 'Apartment');
  assert.equal(record.config, '2 BHK');
  assert.equal(record.areaSqft, 850);
  assert.equal(record.floor, 8);
  assert.equal(record.totalFloors, 12);
  assert.equal(record.ageYears, 7);
  assert.equal(record.areaSource, 'user_provided');
});

test('rejects impossible property values with clear validation errors', () => {
  assert.throws(
    () => validatePropertyRecord({
      type: 'Apartment',
      areaSqft: 0,
      ageYears: -2,
      config: '2 BHK',
    }),
    /areaSqft|ageYears/
  );
});

test('keeps nulls separate from zero when validating', () => {
  const result = validatePropertyRecord({
    type: 'Apartment',
    areaSqft: 600,
    config: '2 BHK',
    ageYears: 0,
    floor: 0,
  });

  assert.equal(result.valid, true);
  assert.equal(result.fields.areaSqft.value, 600);
  assert.equal(result.fields.ageYears.value, 0);
  assert.equal(result.fields.floor.value, 0);
});

test('runValuation returns a valid liquidity payload without crashing', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ elements: [] }) }));
  const result = await runValuation({
    location: 'Andheri East, Mumbai',
    coordinates: [19.1136, 72.8697],
    propertyType: 'apartment',
    propertySubtype: '2bhk',
    sqft: 850,
    areaUnit: 'sqft',
    floor_number: 8,
    total_floors: 12,
    age: 7,
    cityTier: 1,
    enrichment: {
      legalStatus: 'clear',
      occupancy: 'vacant',
      rental: 0,
      images: { exterior: true },
      rawImages: [],
    },
  });

  assert.equal(typeof result.PropIntel, 'number');
  assert.equal(typeof result.timeToSell, 'string');
  assert.equal(typeof result.ltv, 'number');
  assert.equal(typeof result.liquidityAssessment?.resalePotentialIndex, 'number');
  assert.equal(typeof result.distressLiquidation?.netRecoveryValue, 'number');
});

test('bus access raises valuation once for the nearest stop and missing stops give no bonus', async (t) => {
  let elements = [];
  t.mock.method(globalThis, 'fetch', async (url) => ({ ok: true, json: async () => (
    String(url).includes('/api/location/amenities') ? { elements } : {}
  ) }));
  const value = () => runValuation({
    location: 'Andheri East, Mumbai', coordinates: [19.1136, 72.8697],
    propertyType: 'apartment', propertySubtype: '2bhk', sqft: 850,
    areaUnit: 'sqft', age: 7, cityTier: 1,
    enrichment: { legalStatus: 'clear', occupancy: 'vacant', rawImages: [] }
  });
  const baseline = await value();
  const bus = (id, offset) => ({ id, lat: 19.1136 + offset, lon: 72.8697,
    tags: { name: `Bus ${id}`, highway: 'bus_stop' } });
  elements = [bus(1, 0.002)];
  const near = await value();
  assert.ok(Math.abs(near.ipi - baseline.ipi - 3 / 50) < 1e-10);
  assert.ok(near.featureSchema.uncertainty.lowerBound > baseline.featureSchema.uncertainty.lowerBound);
  assert.equal(near.drivers.find(d => d.name === 'Bus Stop Access').impact, '+3 infrastructure points');
  elements.push(bus(2, 0.003));
  assert.equal((await value()).ipi, near.ipi);
  elements = [bus(3, 0.007)];
  assert.ok(Math.abs((await value()).ipi - baseline.ipi - 1 / 50) < 1e-10);
  elements = [bus(4, 0.015)];
  const far = await value();
  assert.equal(far.ipi, baseline.ipi);
  assert.equal(far.drivers.some(d => d.name === 'Bus Stop Access'), false);
});
