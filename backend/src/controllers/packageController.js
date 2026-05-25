import { prisma } from '../services/db.js';

export const getPackages = async (req, res) => {
  const packages = await prisma.package.findMany({
    orderBy: { createdAt: 'desc' }
  });
  res.json(packages);
};

export const getPackage = async (req, res) => {
  const pkg = await prisma.package.findUnique({
    where: { packageId: req.params.id }
  });
  if (!pkg) return res.status(404).json({ message: "Not found" });
  res.json(pkg);
};

export const createPackage = async (req, res) => {
  const { id, packageId, ...data } = req.body;
  const newPkg = await prisma.package.create({
    data: {
      ...data,
      packageId: `pkg_${Date.now()}`,
    }
  });
  res.json(newPkg);
};

export const updatePackage = async (req, res) => {
  const { id, packageId, createdAt, ...data } = req.body;
  const updated = await prisma.package.update({
    where: { packageId: req.params.id },
    data
  });
  res.json(updated);
};

export const deletePackage = async (req, res) => {
  await prisma.package.delete({
    where: { packageId: req.params.id }
  });
  res.json({ success: true });
};
