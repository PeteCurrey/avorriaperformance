import { MAX_JPEG_CHARS } from "@/lib/control/labels";

const MAX_SIDE = 1400;

/** Shrinks a photo on the phone, so it sends on a weak signal. Redrawing also drops the location the camera saved. */
export async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  let side = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  for (let quality = 0.78; quality > 0.3; quality -= 0.12) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * side);
    canvas.height = Math.round(image.height * side);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length < MAX_JPEG_CHARS) return url.split(",")[1];
    side *= 0.85;
  }
  throw new Error();
}
