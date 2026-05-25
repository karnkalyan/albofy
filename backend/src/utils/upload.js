import multer from 'multer';
import fs from 'fs-extra';
import path from 'path';

// Base directory for uploads
const uploadDir = path.join(process.cwd(), 'uploads');

const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    // Check route params first (for edits) then request body (for creation)
    let folderName = req.params.pincode || req.body.pincode;

    // Fallback if no pincode provided yet
    if (!folderName) {
      folderName = req.body.vendorId ? `vendor-${req.body.vendorId}-temp` : 'temp';
    }

    const dir = path.join(uploadDir, folderName);

    try {
      await fs.ensureDir(dir);
      cb(null, dir);
    } catch (err) {
      cb(err, dir);
    }
  },
  filename: (req, file, cb) => {
    // Keep original extension
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${Date.now()}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.pdf'];
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type. Only JPG, PNG, and PDF are allowed.`), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    // Validate sizes dynamically in controller if needed, 
    // but set a reasonable max limit here (e.g., 50MB)
    fileSize: 50 * 1024 * 1024
  }
});
