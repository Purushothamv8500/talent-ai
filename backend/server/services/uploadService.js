import fs from 'fs';
import path from 'path';

// Allowed image MIME types
const ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/svg+xml',
  'image/webp'
];

// Allowed image extensions
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp'];

// Max file size: 5MB
const MAX_FILE_SIZE = 5 * 1024 * 1024;

/**
 * Validates file parameters (extension, MIME type, size).
 * Throws an Error if validation fails.
 * 
 * @param {Object} file - The file object from Multer.
 */
export function validateUploadedImage(file) {
  if (!file) {
    throw new Error('No file uploaded.');
  }

  // 1. Validate File Size
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('Image size exceeds the 5MB limit.');
  }

  // 2. Validate Extension
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    throw new Error('Invalid file type. Supported formats: PNG, JPEG, JPG, GIF, SVG, WEBP.');
  }

  // 3. Validate MIME Type
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    throw new Error('Invalid image file content type.');
  }
}

/**
 * Handles saving/processing the uploaded file.
 * Currently returns a local relative URL path, but can be updated later to upload 
 * to cloud storage providers (S3, Cloudinary, Azure Blob) without changing controller logic.
 * 
 * @param {Object} file - The file object from Multer.
 * @param {string} category - Category like 'logo' or 'banner'.
 * @returns {Promise<string>} The public URL or relative path to the image.
 */
export async function saveImage(file, category = 'company') {
  // Perform basic validations
  validateUploadedImage(file);

  // In the future, cloud storage integration goes here:
  // e.g.:
  // const fileBuffer = fs.readFileSync(file.path);
  // const s3Url = await uploadToS3(fileBuffer, file.originalname, category);
  // fs.unlinkSync(file.path); // remove temp local file
  // return s3Url;

  // Local storage path: files are already written to the uploads directory.
  // We just return the relative path to be served statically.
  const relativeUrl = `/uploads/${file.filename}`;
  console.log(`[UPLOAD_SERVICE] Image saved locally for ${category}: ${relativeUrl}`);
  return relativeUrl;
}
