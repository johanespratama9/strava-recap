import { toPng } from 'html-to-image';
import JSZip from 'jszip';

export const EXPORT_FORMATS = {
  story: {
    label: 'Instagram Story (9:16)',
    shortLabel: '9:16',
    canvasWidth: 540,
    canvasHeight: 960,
    width: 1080,
    height: 1920,
  },
  feed: {
    label: 'Instagram Feed (4:5)',
    shortLabel: '4:5',
    canvasWidth: 540,
    canvasHeight: 675,
    width: 1080,
    height: 1350,
  },
  square: {
    label: 'Square (1:1)',
    shortLabel: '1:1',
    canvasWidth: 540,
    canvasHeight: 540,
    width: 1080,
    height: 1080,
  },
};

export async function renderNodeToPngBlob(node, formatKey = 'story') {
  const format = EXPORT_FORMATS[formatKey] || EXPORT_FORMATS.story;
  const dataUrl = await toPng(node, {
    width: format.canvasWidth,
    height: format.canvasHeight,
    pixelRatio: 2,
    cacheBust: true,
    style: {
      width: `${format.canvasWidth}px`,
      height: `${format.canvasHeight}px`,
    },
  });
  const res = await fetch(dataUrl);
  return res.blob();
}

export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadAllSlidesAsZip(nodesBySlideId, slides, year, formatKey = 'story') {
  const zip = new JSZip();
  for (const slide of slides) {
    const node = nodesBySlideId[slide.id];
    if (!node) continue;
    const blob = await renderNodeToPngBlob(node, formatKey);
    const num = String(slide.number).padStart(2, '0');
    zip.file(`strava-wrapped-${year}-${num}-${slide.id}.png`, blob);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(zipBlob, `strava-wrapped-${year}-${formatKey}.zip`);
}
