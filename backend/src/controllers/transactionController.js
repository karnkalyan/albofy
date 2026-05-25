import { prisma } from '../services/db.js';

export const getTransactions = async (req, res) => {
  try {
    const transactions = await prisma.transaction.findMany({
      include: {
        vendor: { select: { name: true, username: true } },
        package: { select: { name: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

export const createTransaction = async (req, res) => {
  const { vendorId, packageId, amount, type } = req.body;
  if (!vendorId || !packageId || !type) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    // Check if package exists
    const pkg = await prisma.package.findUnique({ where: { packageId } });
    if (!pkg) return res.status(404).json({ message: 'Package not found' });

    // Check if vendor exists
    const vendor = await prisma.vendor.findUnique({ where: { vendorId } });
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    // Create transaction
    const transaction = await prisma.transaction.create({
      data: {
        vendorId,
        packageId,
        amount: amount || pkg.price,
        type, // e.g. "RECHARGE", "UPGRADE"
        status: 'COMPLETED'
      }
    });

    // Update the vendor's package to the new one
    await prisma.vendor.update({
      where: { vendorId },
      data: { packageId, status: 'ACTIVE' }
    });

    res.json(transaction);
  } catch (error) {
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

export const submitPaymentTransaction = async (req, res) => {
  const { vendorId, packageId, amount, type, transactionId } = req.body;
  
  if (!vendorId || !packageId || !transactionId) {
    return res.status(400).json({ message: 'Vendor, package, and transaction ID are required.' });
  }

  try {
    const pkg = await prisma.package.findUnique({ where: { packageId } });
    if (!pkg) return res.status(404).json({ message: 'Package not found' });

    const transaction = await prisma.transaction.create({
      data: {
        vendorId,
        packageId,
        amount: amount || pkg.price,
        type: type || 'REGISTRATION',
        status: 'PENDING',
        transactionId
      }
    });

    res.json(transaction);
  } catch (error) {
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

export const approveTransaction = async (req, res) => {
  const { id } = req.params;

  try {
    const transaction = await prisma.transaction.findUnique({ where: { id } });
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });

    // Update transaction to COMPLETED
    const updatedTransaction = await prisma.transaction.update({
      where: { id },
      data: { status: 'COMPLETED' }
    });

    // Update the vendor's package to the new one and set status to ACTIVE
    await prisma.vendor.update({
      where: { vendorId: transaction.vendorId },
      data: { packageId: transaction.packageId, status: 'ACTIVE' }
    });

    res.json(updatedTransaction);
  } catch (error) {
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};
