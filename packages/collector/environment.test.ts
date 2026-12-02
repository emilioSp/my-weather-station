// Verify device name validation and trimming during collector configuration checks.

import { METER_TYPES } from '@wx/shared';
import { afterAll, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  vi.stubEnv('DEVICES', '[{"type":"indoor","deviceId":"test","deviceName":"test meter"}]');
});

import { environmentSchema } from '#environment.ts';

afterAll(() => {
  vi.unstubAllEnvs();
});

const environmentInput = (devices: unknown[]) => ({ DEVICES: JSON.stringify(devices) });

describe('environment', () => {
  it('GIVEN named devices with surrounding spaces WHEN parsing configuration THEN trims device names', () => {
    const result = environmentSchema.parse(
      environmentInput([
        { type: METER_TYPES.INDOOR, deviceId: 'indoor-device', deviceName: ' Kitchen ' },
        { type: METER_TYPES.OUTDOOR, deviceId: 'outdoor-device', deviceName: 'Garden' },
      ]),
    );

    expect(result.DEVICES.map(({ deviceName }) => deviceName)).toEqual(['Kitchen', 'Garden']);
  });

  it('GIVEN a blank device name WHEN parsing configuration THEN rejects it', () => {
    expect(
      environmentSchema.safeParse(
        environmentInput([
          { type: METER_TYPES.INDOOR, deviceId: 'indoor-device', deviceName: ' ' },
        ]),
      ).success,
    ).toBe(false);
  });

  it('GIVEN duplicate device names WHEN parsing configuration THEN rejects them', () => {
    expect(
      environmentSchema.safeParse(
        environmentInput([
          { type: METER_TYPES.INDOOR, deviceId: 'indoor-device', deviceName: 'same' },
          { type: METER_TYPES.OUTDOOR, deviceId: 'outdoor-device', deviceName: 'same' },
        ]),
      ).success,
    ).toBe(false);
  });
});
