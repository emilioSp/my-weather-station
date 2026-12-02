// Verify shared transformations and schema contracts with independent, explicit scenarios.

import {
  METER_TYPES,
  deviceIdentifiersSchema,
  measurementSchema,
  meterTypeSchema,
  weatherReadingSchema,
} from '@wx/shared';
import { normalizeUuid } from '@wx/shared/utils/normalizeUuid.util.ts';
import { describe, expect, it } from 'vitest';

const reading = {
  temperature: 20,
  dewPoint: 10,
  heatIndex: 21,
  humidity: 50,
  battery: 80,
  signalPowerDBM: -55,
};

const storedMeasurement = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  device_id: 'abc',
  device_name: 'garden',
  device_type: METER_TYPES.OUTDOOR,
  measured_at: '2026-01-01T00:00:00Z',
  address: null,
  temperature: 20,
  humidity: 50,
  dew_point: 10,
  heat_index: 21,
  battery: 80,
  signal_power_dbm: -55,
};

describe('normalizeUuid', () => {
  it.each([
    { label: 'uppercase hyphenated ID', input: 'FD3D-ABCD', expected: 'fd3dabcd' },
    { label: 'omitted ID', input: undefined, expected: '' },
  ])('GIVEN an $label WHEN normalizing THEN returns "$expected"', ({ input, expected }) => {
    expect(normalizeUuid(input)).toBe(expected);
  });
});

describe('shared schemas', () => {
  it('GIVEN an indoor meter type WHEN validating it THEN accepts indoor', () => {
    expect(meterTypeSchema.parse(METER_TYPES.INDOOR)).toBe(METER_TYPES.INDOOR);
  });

  it('GIVEN an unknown meter type WHEN validating it THEN reports an invalid type value', () => {
    expect(meterTypeSchema.safeParse('other').error?.issues).toEqual([
      expect.objectContaining({ path: [], code: 'invalid_value' }),
    ]);
  });

  it('GIVEN an uppercase device ID WHEN validating identifiers THEN lowercases it and defaults the address to null', () => {
    expect(deviceIdentifiersSchema.parse({ deviceId: 'AbC' })).toEqual({
      deviceId: 'abc',
      address: null,
    });
  });

  it('GIVEN no device ID or address WHEN validating identifiers THEN reports that an identifier is required', () => {
    expect(deviceIdentifiersSchema.safeParse({}).error?.issues).toEqual([
      expect.objectContaining({ path: [], message: 'A device ID or address is required' }),
    ]);
  });

  it('GIVEN numeric weather values WHEN validating a reading THEN preserves the values', () => {
    expect(weatherReadingSchema.parse(reading)).toEqual(reading);
  });

  it('GIVEN an otherwise valid reading with a string battery WHEN validating it THEN reports only the battery type error', () => {
    expect(weatherReadingSchema.safeParse({ ...reading, battery: '80' }).error?.issues).toEqual([
      expect.objectContaining({ path: ['battery'], code: 'invalid_type', expected: 'number' }),
    ]);
  });

  it('GIVEN a stored measurement WHEN validating it THEN preserves the snake-case fields', () => {
    expect(measurementSchema.parse(storedMeasurement)).toEqual(storedMeasurement);
  });

  it('GIVEN an otherwise valid measurement with an invalid UUID WHEN validating it THEN reports only the ID format error', () => {
    const result = measurementSchema.safeParse({
      ...storedMeasurement,
      id: 'not-a-uuid',
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ['id'], code: 'invalid_format', format: 'uuid' }),
    ]);
  });
});
