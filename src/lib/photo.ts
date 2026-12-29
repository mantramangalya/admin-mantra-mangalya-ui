import { config } from '../config';

const LONGEST_SIDE = 640;

/** Address of a photo from the sheet: a full link, or a file name on the public website. */
export const photoAddress = (value: string): string =>
  !value || /^https:\/\//i.test(value) ? value : config.photoFolder + encodeURIComponent(value);

/** Makes a chosen photo small, as JPEG in base64. Drawing it again also drops the location. */
export async function shrinkPhoto(file: File): Promise<string> {
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('This photo could not be opened. Choose a JPG or PNG photo.');
  }
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
}
