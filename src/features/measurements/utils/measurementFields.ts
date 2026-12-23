/** Input name, label, unit and inclusive backend limits of each body measurement. */
export const measurementFields = [
  ['heightCm', 'Chiều cao', 'cm', 100, 250],
  ['weightKg', 'Cân nặng', 'kg', 30, 200],
  ['chest', 'Vòng ngực', 'cm', 50, 150],
  ['waist', 'Vòng eo', 'cm', 40, 150],
  ['hip', 'Vòng hông', 'cm', 50, 150],
] as const;

/** Name of one body measurement, matching the backend payload. */
export type MeasurementKey = (typeof measurementFields)[number][0];
