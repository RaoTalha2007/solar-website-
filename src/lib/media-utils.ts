/**
 * Compress an image and convert it to WebP format natively using HTML Canvas.
 * Non-image files like PDFs are passed through as-is.
 */
export async function compressAndConvertToWebp(
  file: File,
  maxWidth = 1200,
  maxHeight = 1200,
  quality = 0.8
): Promise<{ base64: string; type: string; name: string }> {
  return new Promise((resolve, reject) => {
    // If it's a PDF or already a WebP or other non-image, or if compression isn't applicable
    if (!file.type.startsWith("image/") || file.type === "image/gif") {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve({
          base64: reader.result as string,
          type: file.type,
          name: file.name
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
      return;
    }

    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(img.src);
      const canvas = document.createElement("canvas");
      let width = img.width;
      let height = img.height;

      // Downscale proportionally if needed
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      if (height > maxHeight) {
        width = Math.round((width * maxHeight) / height);
        height = maxHeight;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas 2D Context could not be acquired"));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      
      // Compress and export to WebP
      const webpDataUrl = canvas.toDataURL("image/webp", quality);
      
      // Generate WebP filename
      const dotIndex = file.name.lastIndexOf(".");
      const baseName = dotIndex !== -1 ? file.name.substring(0, dotIndex) : file.name;
      const newName = `${baseName.replace(/[^a-zA-Z0-9]/g, "_")}.webp`;

      resolve({
        base64: webpDataUrl,
        type: "image/webp",
        name: newName
      });
    };
    img.onerror = (err) => reject(err);
  });
}
