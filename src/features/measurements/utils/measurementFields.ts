import { msg } from '../../../shared/i18n/language.ts';
/** Input name, label, unit and inclusive backend limits of each body measurement. */
export const measurementFields = [
  ['heightCm', msg('Height'), 'cm', 100, 250],
  ['weightKg', msg('Weight'), 'kg', 30, 200],
  ['chest', msg('Chest measurement'), 'cm', 50, 150],
  ['waist', msg('Waist'), 'cm', 40, 150],
  ['hip', msg('Hip measurement'), 'cm', 50, 150],
] as const;

/** Name of one body measurement, matching the backend payload. */
export type MeasurementKey = (typeof measurementFields)[number][0];
