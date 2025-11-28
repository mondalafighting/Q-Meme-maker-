import JSZip from 'jszip';

/**
 * Slices a grid image into individual cell images.
 * @param imageSrc Base64 or URL of the source image
 * @param rows Number of rows (default 4)
 * @param cols Number of columns (default 6)
 * @returns Array of Blobs representing the individual stickers
 */
export const sliceImage = async (imageSrc: string, rows: number = 4, cols: number = 6): Promise<Blob[]> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = async () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error("Could not get canvas context"));
          return;
        }

        const pieceWidth = Math.floor(img.width / cols);
        const pieceHeight = Math.floor(img.height / rows);
        const blobs: Blob[] = [];

        // Loop through grid
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            canvas.width = pieceWidth;
            canvas.height = pieceHeight;
            
            // Clear canvas
            ctx.clearRect(0, 0, pieceWidth, pieceHeight);
            
            // Draw slice
            ctx.drawImage(
              img, 
              x * pieceWidth, y * pieceHeight, // Source X, Y
              pieceWidth, pieceHeight,         // Source W, H
              0, 0,                            // Dest X, Y
              pieceWidth, pieceHeight          // Dest W, H
            );

            // Convert to blob
            const blob = await new Promise<Blob | null>(resolveBlob => 
              canvas.toBlob(resolveBlob, 'image/png')
            );

            if (blob) {
              blobs.push(blob);
            }
          }
        }
        resolve(blobs);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = (err) => reject(err);
    img.src = imageSrc;
  });
};

/**
 * Slices the image and triggers a ZIP download.
 */
export const downloadStickersAsZip = async (imageSrc: string) => {
  const zip = new JSZip();
  
  // 1. Slice Images
  const blobs = await sliceImage(imageSrc);

  // 2. Add to ZIP
  blobs.forEach((blob, index) => {
    // Pad index for correct sorting (01, 02, ... 24)
    const fileName = `sticker_${(index + 1).toString().padStart(2, '0')}.png`;
    zip.file(fileName, blob);
  });

  // 3. Generate ZIP blob
  const content = await zip.generateAsync({ type: "blob" });

  // 4. Trigger Download
  const link = document.createElement('a');
  link.href = URL.createObjectURL(content);
  link.download = "q-meme-stickers-pack.zip";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
};