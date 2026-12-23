/** Formats the server signs for; other files are refused before any request. */
export const productImageTypes: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

/** Largest accepted file in bytes (10 MB), the image limit of a free Cloudinary plan. */
export const maxProductImageBytes = 10 * 1024 * 1024;

/**
 * Checks a chosen file before it is uploaded.
 * @param {Pick<File, 'type' | 'size'>} file - Browser-reported type and size in bytes.
 * @returns {string | null} Reason to refuse the file, or null when it can be sent.
 */
export function getProductImageFileError(
  file: Pick<File, 'type' | 'size'>,
): string | null {
  if (!productImageTypes.includes(file.type))
    return 'Chỉ nhận ảnh JPG, PNG hoặc WebP.';
  if (!file.size) return 'Tệp này rỗng.';
  return file.size > maxProductImageBytes ? 'Ảnh tối đa 10 MB.' : null;
}
