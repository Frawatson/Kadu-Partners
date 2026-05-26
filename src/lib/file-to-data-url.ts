/**
 * Read a File into a data: URL.
 *
 * Used by the smoke-test photo uploaders (storefront, product, wizard
 * step-5) so a picked image is self-contained when it lands in the
 * store/catalog payload — there's no real upload endpoint in the
 * smoke-test backend, and the previously-returned `/mock/uploads/…`
 * placeholder URLs were 404s in the browser, leaving broken thumbnails.
 *
 * Real backend will replace these call sites with a true multipart
 * upload that returns a CDN URL.
 */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === "string") {
        resolve(result);
      } else {
        reject(new Error("FileReader returned a non-string result"));
      }
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error("File read failed"));
    reader.readAsDataURL(file);
  });
}
