import { prisma } from '../services/db.js';
import fs from 'fs-extra';
import path from 'path';

export const getAllAlbums = async (req, res) => {
  const albums = await prisma.album.findMany({
    orderBy: { createdAt: 'desc' }
  });
  res.json(albums);
};

export const getAlbumsByVendor = async (req, res) => {
  const albums = await prisma.album.findMany({
    where: { vendorId: req.params.vendorId },
    include: { images: true },
    orderBy: { createdAt: 'desc' }
  });
  
  const formattedAlbums = albums.map(a => ({
    ...a,
    images: a.images.sort((x, y) => x.order - y.order).map(i => ({ id: i.id, url: i.url, order: i.order }))
  }));
  res.json(formattedAlbums);
};

export const getAlbumByPincode = async (req, res) => {
  const album = await prisma.album.findUnique({
    where: { pincode: req.params.pincode },
    include: { images: true, vendor: true }
  });

  if (!album) return res.status(404).json({ message: "Not found" });

  const formatted = {
    ...album,
    images: album.images.sort((x, y) => x.order - y.order).map(i => ({ id: i.id, url: i.url, order: i.order }))
  };
  res.json(formatted);
};

export const generateVendorPincode = async (vendorId) => {
  const vendor = await prisma.vendor.findUnique({ where: { vendorId } });
  if (!vendor) throw new Error("Vendor not found");

  const letters = vendor.name.replace(/[^a-zA-Z]/g, '').toUpperCase();
  const prefix = letters.substring(0, 3) || "ALB";

  const lastAlbum = await prisma.album.findFirst({
    where: { pincode: { startsWith: prefix } },
    orderBy: { pincode: 'desc' }
  });

  let num = 1;
  if (lastAlbum) {
    const lastNumStr = lastAlbum.pincode.replace(prefix, '');
    const lastNum = parseInt(lastNumStr, 10);
    if (!isNaN(lastNum)) num = lastNum + 1;
  }
  return `${prefix}${num.toString().padStart(3, '0')}`;
};

export const generatePincodeHandler = async (req, res) => {
  try {
    const pincode = await generateVendorPincode(req.params.vendorId);
    res.json({ pincode });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createAlbum = async (req, res) => {
  const uploadDir = req.body.pincode ? path.join(process.cwd(), 'uploads', req.body.pincode) : null;
  
  try {
    const { vendorId, customerName, pincode } = req.body;
    
    if (!pincode) {
      throw new Error("Pincode must be generated and passed before uploading");
    }

    const vendor = await prisma.vendor.findUnique({
      where: { vendorId },
      include: { package: true }
    });

    if (!vendor) return res.status(404).json({ message: "Vendor not found" });

    const pkg = vendor.package;
    if (!pkg) throw new Error("Vendor does not have an active package");

    // Validations
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const albumsToday = await prisma.album.count({ where: { vendorId, createdAt: { gte: startOfDay } } });
    if (albumsToday >= pkg.maxAlbumsPerDay) throw new Error("Exceeded daily album limit");

    const albumsThisMonth = await prisma.album.count({ where: { vendorId, createdAt: { gte: startOfMonth } } });
    if (albumsThisMonth >= pkg.maxAlbumsPerMonth) throw new Error("Exceeded monthly album limit");

    const coverFile = req.files?.coverImage ? req.files.coverImage[0] : null;
    const backFile = req.files?.backImage ? req.files.backImage[0] : null;
    const imageFiles = req.files?.images || [];

    if (imageFiles.length > pkg.maxPagesPerAlbum) {
      throw new Error(`Exceeded maximum pages per album (${pkg.maxPagesPerAlbum})`);
    }

    const maxSizeBytes = pkg.maxImageSizeMB * 1024 * 1024;
    const allFiles = [coverFile, backFile, ...imageFiles].filter(Boolean);
    for (const file of allFiles) {
      if (file.size > maxSizeBytes) {
        throw new Error(`File ${file.originalname} exceeds the maximum allowed size of ${pkg.maxImageSizeMB}MB`);
      }
    }

    const validityDays = pkg.albumValidityDays || 30;
    const expiresAt = new Date(now.getTime() + validityDays * 24 * 60 * 60 * 1000);

    const coverImageUrl = coverFile ? `/uploads/${pincode}/${coverFile.filename}` : null;
    const backImageUrl = backFile ? `/uploads/${pincode}/${backFile.filename}` : null;

    const newAlbum = await prisma.album.create({
      data: {
        pincode,
        vendorId,
        customerName,
        expiresAt,
        coverImage: coverImageUrl,
        backImage: backImageUrl,
        images: {
          create: imageFiles.map((file, i) => ({
            url: `/uploads/${pincode}/${file.filename}`,
            order: i
          }))
        }
      },
      include: { images: true }
    });

    const formatted = {
      ...newAlbum,
      images: newAlbum.images.sort((x, y) => x.order - y.order).map(i => ({ id: i.id, url: i.url, order: i.order }))
    };
    
    res.json(formatted);
  } catch (error) {
    console.error(error);
    // Cleanup files if validation fails
    if (uploadDir) {
      await fs.remove(uploadDir).catch(e => console.error("Failed to cleanup directory", e));
    }
    res.status(500).json({ message: "Error: " + error.message });
  }
};

export const rearrangeImages = async (req, res) => {
  try {
    const { images } = req.body; // Array of { id, order }
    
    // Update all in a transaction
    await prisma.$transaction(
      images.map(img => 
        prisma.image.update({
          where: { id: img.id },
          data: { order: img.order }
        })
      )
    );
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getSubscriptionStatus = async (req, res) => {
  const { vendorId } = req.params;
  
  const vendor = await prisma.vendor.findUnique({
    where: { vendorId },
    include: { package: true }
  });

  if (!vendor || !vendor.package) return res.json(null);

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const albumsToday = await prisma.album.count({ where: { vendorId, createdAt: { gte: startOfDay } } });
  const albumsThisMonth = await prisma.album.count({ where: { vendorId, createdAt: { gte: startOfMonth } } });

  res.json({ package: vendor.package, albumsToday, albumsThisMonth });
};

export const addImagesToAlbum = async (req, res) => {
  const { pincode } = req.params;
  const imageFiles = req.files?.images || [];
  const coverFile = req.files?.coverImage ? req.files.coverImage[0] : null;
  const backFile = req.files?.backImage ? req.files.backImage[0] : null;

  if (imageFiles.length === 0 && !coverFile && !backFile) return res.status(400).json({ message: "No files provided" });

  try {
    const album = await prisma.album.findUnique({
      where: { pincode },
      include: { vendor: { include: { package: true } }, images: true }
    });

    if (!album) return res.status(404).json({ message: "Album not found" });

    const pkg = album.vendor.package;
    if (!pkg) throw new Error("Vendor does not have an active package");

    if (album.images.length + imageFiles.length > pkg.maxPagesPerAlbum) {
      throw new Error(`Adding these images exceeds maximum pages per album (${pkg.maxPagesPerAlbum})`);
    }

    const maxSizeBytes = pkg.maxImageSizeMB * 1024 * 1024;
    const allFiles = [coverFile, backFile, ...imageFiles].filter(Boolean);
    for (const file of allFiles) {
      if (file.size > maxSizeBytes) {
        throw new Error(`File ${file.originalname} exceeds the maximum allowed size of ${pkg.maxImageSizeMB}MB`);
      }
    }

    let updateData = {};
    if (coverFile) updateData.coverImage = `/uploads/${pincode}/${coverFile.filename}`;
    if (backFile) updateData.backImage = `/uploads/${pincode}/${backFile.filename}`;

    if (Object.keys(updateData).length > 0) {
      await prisma.album.update({
        where: { id: album.id },
        data: updateData
      });
    }

    // Determine the highest order to append after
    const maxOrder = album.images.length > 0 ? Math.max(...album.images.map(img => img.order)) : -1;

    let newImages = [];
    if (imageFiles.length > 0) {
      newImages = await prisma.$transaction(
        imageFiles.map((file, i) => 
          prisma.image.create({
            data: {
              albumId: album.id,
              url: `/uploads/${pincode}/${file.filename}`,
              order: maxOrder + 1 + i
            }
          })
        )
      );
    }

    res.json({ success: true, newImages, coverImage: updateData.coverImage, backImage: updateData.backImage });
  } catch (error) {
    console.error(error);
    // Cleanup newly uploaded files on error
    const allFiles = [req.files?.coverImage?.[0], req.files?.backImage?.[0], ...(req.files?.images || [])].filter(Boolean);
    for (const file of allFiles) {
      const filePath = path.join(process.cwd(), 'uploads', pincode, file.filename);
      await fs.remove(filePath).catch(() => {});
    }
    res.status(500).json({ message: error.message });
  }
};

export const deleteImageFromAlbum = async (req, res) => {
  const { imageId } = req.params;
  try {
    const image = await prisma.image.findUnique({ where: { id: imageId } });
    if (!image) return res.status(404).json({ message: "Image not found" });

    // Try to remove from disk
    const filePath = path.join(process.cwd(), image.url);
    await fs.remove(filePath).catch(e => console.error("Failed to delete file from disk:", e));

    await prisma.image.delete({ where: { id: imageId } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
