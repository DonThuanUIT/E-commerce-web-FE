/** Signed permission to upload images straight to Cloudinary for up to one hour. */
export interface ImageUploadTicket {
  /** Cloudinary endpoint receiving the multipart POST. */
  uploadUrl: string;
  /** Form fields sent unchanged with the file; editing one breaks the signature. */
  fields: Record<string, string>;
}

/** Progress of the batch being uploaded. */
export interface ImageUploadProgress {
  /** One-based position of the file in progress. */
  current: number;
  /** Number of files in the batch, excluding files rejected before upload. */
  total: number;
}
