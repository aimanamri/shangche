import { asset } from '../data/content';

/** Text of one recap card. */
export interface Story { title: string; big: string; text: string }

const picture = (src: string) => new Promise<HTMLImageElement>((done, fail) => {
  const image = new Image();
  image.onload = () => done(image);
  image.onerror = () => fail(new Error(`No image ${src}`));
  image.src = asset(src);
});

/** Breaks a text into lines that fit. */
function lines(c: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > width) { out.push(line); line = word; } else line = next;
  }
  return [...out, line];
}

/** Draws one recap card as a PNG of 1080 x 1920 pixels, the size of a phone story. */
export async function storyImage(story: Story, month: string): Promise<Blob> {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 }), c = canvas.getContext('2d')!;
  const [far, near, rail, train] = await Promise.all(['far', 'near', 'viaduct', 'train'].map((n) => picture(`art/${n}-night.png`)));
  await document.fonts.ready;
  const font = (weight: number, size: number) => { c.font = `${weight} ${size}px Overpass, "PingFang SC", "Microsoft YaHei", sans-serif`; };
  c.fillStyle = '#023047';
  c.fillRect(0, 0, 1080, 1920);
  // Pixel art must stay sharp, so each pixel becomes a block of 6.
  c.imageSmoothingEnabled = false;
  const px = 6;
  const layer = (image: HTMLImageElement, bottom: number, from = 0) => { for (let x = -from; x < 1080; x += image.width * px) c.drawImage(image, x, 1920 - bottom * px - image.height * px, image.width * px, image.height * px); };
  layer(far!, 24, 2300); layer(near!, 18, 2300); layer(rail!, 0);
  c.drawImage(train!, 0, 0, train!.width, train!.height / 2, 24, 1920 - 58 * px, train!.width * px, (train!.height / 2) * px);
  c.fillStyle = '#ffb703';
  c.fillRect(0, 0, 1080, 24);
  font(800, 52); c.fillText('上车 Shangche', 90, 170);
  c.fillStyle = '#8ecae6'; font(600, 48); c.fillText(month, 90, 240);
  c.fillStyle = '#ffffff';
  font(700, 76); let y = 480;
  for (const l of lines(c, story.title, 900)) { c.fillText(l, 90, y); y += 92; }
  let size = 250;
  do { font(900, size); size -= 10; } while (c.measureText(story.big).width > 900);
  c.fillStyle = '#ffb703'; c.fillText(story.big, 90, y + 220); y += 340;
  c.fillStyle = '#ffffff'; font(500, 52);
  for (const l of lines(c, story.text, 900)) { c.fillText(l, 90, y); y += 70; }
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/png'));
}

/** Saves a file. On a phone it opens the share menu, because a download is hard to find there. */
export async function saveFile(file: File): Promise<void> {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
    }
  }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
