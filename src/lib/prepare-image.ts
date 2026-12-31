const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_SIDE = 4096;

/** Sizes an image may be reduced to, longest side in pixels, until it is small enough. */
const REDUCED = [2560, 1920, 1280];

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));

function draw(image: ImageBitmap, longest: number) {
  const scale = Math.min(1, longest / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Makes a picked file fit what realm-api takes. A photo that is too large is scaled down;
 * anything that fits is sent untouched. Throws an error that can be shown as it is.
 */
async function prepareImage(file: File): Promise<File> {
  const image = await createImageBitmap(file).catch(() => null);
  if (!image)
    throw new Error("This browser cannot read that file as an image.");
  try {
    const fits =
      IMAGE_TYPES.includes(file.type) &&
      file.size <= MAX_BYTES &&
      Math.max(image.width, image.height) <= MAX_SIDE;
    if (fits) return file;
    if (file.type === "image/gif")
      throw new Error("Animated images can be at most 4 MB and 4096 pixels.");

    for (const longest of REDUCED) {
      const canvas = draw(image, longest);
      let blob = await toBlob(canvas, "image/webp");
      // Browsers that cannot write WebP answer with PNG, which is too large for photos
      if (blob && blob.type !== "image/webp" && blob.size > MAX_BYTES)
        blob = await toBlob(canvas, "image/jpeg");
      if (blob && blob.size <= MAX_BYTES)
        return new File([blob], file.name, { type: blob.type });
    }
    throw new Error("That image is too large.");
  } finally {
    image.close();
  }
}

/** Uploads an image and returns the address to use for it in a note. */
export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.set("file", await prepareImage(file));
  let response: Response;
  try {
    response = await fetch("/api/images", { method: "POST", body });
  } catch {
    throw new Error("The image could not be sent. Check your connection.");
  }
  const answer = await response.json().catch(() => ({}));
  if (response.status === 401)
    throw new Error("You are signed out. Sign in again to add images.");
  if (!response.ok || typeof answer.url !== "string")
    throw new Error(answer.error ?? "The image could not be stored.");
  return answer.url;
}
