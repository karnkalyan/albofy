import express from 'express';
import { login, logout } from '../controllers/authController.js';
import { getPackages, getPackage, createPackage, updatePackage, deletePackage } from '../controllers/packageController.js';
import { getVendors, getVendor, createVendor, updateVendor, deleteVendor } from '../controllers/vendorController.js';
import { getTransactions, createTransaction, submitPaymentTransaction, approveTransaction } from '../controllers/transactionController.js';
import { getAllAlbums, getAlbumsByVendor, getAlbumByPincode, createAlbum, getSubscriptionStatus, generatePincodeHandler, rearrangeImages, addImagesToAlbum, deleteImageFromAlbum } from '../controllers/albumController.js';
import { verifyToken, verifyAdmin, verifyVendor } from '../middleware/authMiddleware.js';
import { upload } from '../utils/upload.js';

const router = express.Router();

// Auth
router.post('/auth/login', login);
router.post('/auth/logout', logout);

// Packages (Admin only)
router.get('/packages', getPackages); // Public for signup if needed, but let's keep it simple
router.get('/packages/:id', getPackage);
router.post('/packages', verifyToken, verifyAdmin, createPackage);
router.put('/packages/:id', verifyToken, verifyAdmin, updatePackage);
router.delete('/packages/:id', verifyToken, verifyAdmin, deletePackage);

// Vendors
router.post('/vendors/register', createVendor); // Public self-registration
router.get('/vendors', verifyToken, verifyAdmin, getVendors);
router.get('/vendors/:id', verifyToken, verifyAdmin, getVendor);
router.post('/vendors', verifyToken, verifyAdmin, createVendor);
router.put('/vendors/:id', verifyToken, verifyAdmin, updateVendor);
router.delete('/vendors/:id', verifyToken, verifyAdmin, deleteVendor);
router.get('/vendors/:vendorId/subscription', getSubscriptionStatus);

// Transactions
router.get('/transactions', verifyToken, verifyAdmin, getTransactions);
router.post('/transactions', verifyToken, verifyAdmin, createTransaction);
router.put('/transactions/:id/approve', verifyToken, verifyAdmin, approveTransaction);
router.post('/vendors/transactions', verifyToken, verifyVendor, submitPaymentTransaction);

// Albums
router.get('/albums', getAllAlbums);
router.get('/vendors/:vendorId/albums', getAlbumsByVendor);
router.get('/albums/:pincode', getAlbumByPincode);
router.get('/albums/generate-pincode/:vendorId', verifyToken, verifyVendor, generatePincodeHandler);

router.post('/albums', verifyToken, verifyVendor, upload.fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'backImage', maxCount: 1 },
  { name: 'images', maxCount: 100 }
]), createAlbum);

router.put('/albums/rearrange', verifyToken, verifyVendor, rearrangeImages);
router.put('/albums/:pincode/images', verifyToken, verifyVendor, upload.fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'backImage', maxCount: 1 },
  { name: 'images', maxCount: 100 }
]), addImagesToAlbum);
router.delete('/albums/images/:imageId', verifyToken, verifyVendor, deleteImageFromAlbum);

export default router;
