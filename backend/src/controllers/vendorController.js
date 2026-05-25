import { prisma } from '../services/db.js';
import bcrypt from 'bcrypt';

export const getVendors = async (req, res) => {
  const vendors = await prisma.vendor.findMany({
    include: { package: true }
  });
  // Exclude passwords
  const safeVendors = vendors.map(({ password, ...v }) => v);
  res.json(safeVendors);
};

export const getVendor = async (req, res) => {
  const vendor = await prisma.vendor.findUnique({
    where: { vendorId: req.params.id },
    include: { package: true }
  });
  if (!vendor) return res.status(404).json({ message: "Not found" });
  const { password, ...safeVendor } = vendor;
  res.json(safeVendor);
};

export const createVendor = async (req, res) => {
  const { id, vendorId, package: _, password, username, status, ...data } = req.body;
  
  if (!username) {
    return res.status(400).json({ message: 'Username is required' });
  }
  if (!password) {
    return res.status(400).json({ message: 'Password is required' });
  }

  // Check if username already exists
  const existing = await prisma.vendor.findUnique({ where: { username } });
  if (existing) {
    return res.status(400).json({ message: 'Username already taken' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  
  const newVendor = await prisma.vendor.create({
    data: {
      ...data,
      username,
      password: hashedPassword,
      status: status || 'PENDING',
      vendorId: `vendor_${Date.now()}`
    },
    include: { package: true }
  });
  const { password: __, ...safeVendor } = newVendor;
  res.json(safeVendor);
};

export const updateVendor = async (req, res) => {
  const { id, vendorId, package: _, password, username, ...data } = req.body;
  
  if (password) {
    data.password = await bcrypt.hash(password, 10);
  }

  if (username) {
    // Check if username already taken by another vendor
    const existing = await prisma.vendor.findUnique({ where: { username } });
    if (existing && existing.vendorId !== req.params.id) {
      return res.status(400).json({ message: 'Username already taken by another vendor' });
    }
    data.username = username;
  }

  const updated = await prisma.vendor.update({
    where: { vendorId: req.params.id },
    data,
    include: { package: true }
  });
  const { password: __, ...safeVendor } = updated;
  res.json(safeVendor);
};

export const deleteVendor = async (req, res) => {
  await prisma.vendor.delete({
    where: { vendorId: req.params.id }
  });
  res.json({ success: true });
};
