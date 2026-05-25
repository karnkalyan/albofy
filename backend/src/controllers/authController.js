import { prisma } from '../services/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey';

export const login = async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password required' });
  }

  try {
    const admin = await prisma.admin.findUnique({ where: { username } });
    if (admin) {
      const validPassword = await bcrypt.compare(password, admin.password);
      if (validPassword) {
        const token = jwt.sign({ username: admin.username, role: 'admin' }, JWT_SECRET, { expiresIn: '1d' });
        res.cookie('accessToken', token, { httpOnly: true, sameSite: 'strict' });
        return res.json({ role: 'admin', name: 'Super Admin', vendorData: null });
      }
    }

    const vendor = await prisma.vendor.findUnique({
      where: { username },
      include: { package: true }
    });

    if (vendor) {
      const validPassword = await bcrypt.compare(password, vendor.password);
      if (validPassword) {
        const { password: _, ...vendorData } = vendor;
        const token = jwt.sign({ id: vendor.id, vendorId: vendor.vendorId, role: 'vendor' }, JWT_SECRET, { expiresIn: '1d' });
        res.cookie('accessToken', token, { httpOnly: true, sameSite: 'strict' });
        return res.json({ role: 'vendor', name: vendor.name, vendorData });
      }
    }

    return res.status(401).json({ message: 'Invalid credentials' });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

export const logout = async (req, res) => {
  res.clearCookie('accessToken');
  res.json({ message: 'Logged out successfully' });
};

