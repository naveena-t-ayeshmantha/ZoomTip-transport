export type StoredFile = {
  /** Public URL to put in <img src>. */
  url: string;
  /** Opaque identifier the driver needs to delete the file later. */
  key: string;
};

export interface StorageDriver {
  readonly name: string;
  /** Persist an already-validated image. `folder` is a logical namespace, e.g. "buses". */
  upload(input: { buffer: Buffer; ext: string; contentType: string; folder: string }): Promise<StoredFile>;
  delete(key: string): Promise<void>;
}
