export const evidenceTypes = ['image/jpeg', 'image/png', 'image/webp'];
export const evidenceLimit = 3;
export const evidenceMaxBytes = 2 * 1024 * 1024;

export function validateEvidence(files: File[]) {
  if (files.length > evidenceLimit) return 'Attach at most three photos.';
  if (
    files.some((file) => !evidenceTypes.includes(file.type) || file.size === 0)
  ) {
    return 'Use non-empty JPEG, PNG or WebP images.';
  }
  if (files.reduce((bytes, file) => bytes + file.size, 0) > evidenceMaxBytes) {
    return 'Keep the combined image size under 2 MB.';
  }
}

export function toEvidenceUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.onabort = () =>
      reject(new Error(`Reading ${file.name} was interrupted.`));
    reader.readAsDataURL(file);
  });
}
