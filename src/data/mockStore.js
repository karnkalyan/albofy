const getApiUrl = () => {
  const url = import.meta.env.VITE_API_BASE_URL || '/api';
  if (url.startsWith('http://localhost') || url.startsWith('http://127.0.0.1')) {
    return url.replace('localhost', window.location.hostname).replace('127.0.0.1', window.location.hostname);
  }
  return url;
};
const API_BASE_URL = getApiUrl();

const fetchOptions = (options = {}) => ({
  ...options,
  credentials: 'include',
  headers: {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...options.headers
  }
});

// ─── Auth ───────────────────────────────────────────────────────
export const authenticateUser = async (username, password) => {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/login`, fetchOptions({
      method: 'POST',
      body: JSON.stringify({ username, password })
    }));
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || "Invalid username or password");
    }
    return data;
  } catch (error) {
    console.error("Auth error:", error);
    throw error;
  }
};

export const logoutUser = async () => {
  await fetch(`${API_BASE_URL}/auth/logout`, fetchOptions({ method: 'POST' }));
};

// ─── Packages ───────────────────────────────────────────────────
export const getPackages = async () => {
  const res = await fetch(`${API_BASE_URL}/packages`, fetchOptions());
  return res.json();
};

export const getPackage = async (packageId) => {
  const res = await fetch(`${API_BASE_URL}/packages/${packageId}`, fetchOptions());
  if (!res.ok) return null;
  return res.json();
};

export const createPackage = async (pkgData) => {
  const res = await fetch(`${API_BASE_URL}/packages`, fetchOptions({
    method: 'POST',
    body: JSON.stringify(pkgData)
  }));
  return res.json();
};

export const updatePackage = async (packageId, updates) => {
  const res = await fetch(`${API_BASE_URL}/packages/${packageId}`, fetchOptions({
    method: 'PUT',
    body: JSON.stringify(updates)
  }));
  return res.json();
};

export const deletePackage = async (packageId) => {
  await fetch(`${API_BASE_URL}/packages/${packageId}`, fetchOptions({ method: 'DELETE' }));
};

// ─── Vendors ────────────────────────────────────────────────────
export const getVendors = async () => {
  const res = await fetch(`${API_BASE_URL}/vendors`, fetchOptions());
  return res.json();
};

export const getVendor = async (vendorId) => {
  const res = await fetch(`${API_BASE_URL}/vendors/${vendorId}`, fetchOptions());
  if (!res.ok) return null;
  return res.json();
};

export const createVendor = async (vendorData) => {
  const res = await fetch(`${API_BASE_URL}/vendors`, fetchOptions({
    method: 'POST',
    body: JSON.stringify(vendorData)
  }));
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Failed to create vendor');
  }
  return data;
};

export const updateVendor = async (vendorId, updates) => {
  const res = await fetch(`${API_BASE_URL}/vendors/${vendorId}`, fetchOptions({
    method: 'PUT',
    body: JSON.stringify(updates)
  }));
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Failed to update vendor');
  }
  return data;
};

export const deleteVendor = async (vendorId) => {
  await fetch(`${API_BASE_URL}/vendors/${vendorId}`, fetchOptions({ method: 'DELETE' }));
};

export const registerVendor = async (vendorData) => {
  const res = await fetch(`${API_BASE_URL}/vendors/register`, fetchOptions({
    method: 'POST',
    body: JSON.stringify(vendorData)
  }));
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Failed to register studio');
  }
  return data;
};

export const assignPackageToVendor = async (vendorId, packageId) => {
  return await updateVendor(vendorId, { packageId });
};

// ─── Transactions ───────────────────────────────────────────────
export const getTransactions = async () => {
  const res = await fetch(`${API_BASE_URL}/transactions`, fetchOptions());
  return res.json();
};

export const createTransaction = async (transactionData) => {
  const res = await fetch(`${API_BASE_URL}/transactions`, fetchOptions({
    method: 'POST',
    body: JSON.stringify(transactionData)
  }));
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to process transaction');
  return data;
};

export const submitPayment = async (paymentData) => {
  const res = await fetch(`${API_BASE_URL}/vendors/transactions`, fetchOptions({
    method: 'POST',
    body: JSON.stringify(paymentData)
  }));
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to submit payment');
  return data;
};

export const approvePayment = async (transactionId) => {
  const res = await fetch(`${API_BASE_URL}/transactions/${transactionId}/approve`, fetchOptions({
    method: 'PUT'
  }));
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to approve payment');
  return data;
};

// ─── Albums ─────────────────────────────────────────────────────
export const getAlbums = async () => {
  const res = await fetch(`${API_BASE_URL}/albums`, fetchOptions());
  return res.json();
};

export const getAlbum = async (pincode) => {
  if (pincode.toUpperCase() === 'DEFAULT' || pincode.toUpperCase() === 'SAMPLE') {
    return {
      pincode: pincode.toUpperCase(),
      customerName: "Sample Client",
      coverImage: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80",
      backImage: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=800&q=80",
      vendor: { name: "Albofy Studio", palette: { '--vendor-primary': '#10b981' } },
      images: [
        { url: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80", order: 1 },
        { url: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=800&q=80", order: 2 },
        { url: "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=800&q=80", order: 3 },
        { url: "https://images.unsplash.com/photo-1519671115279-2315d18d0092?auto=format&fit=crop&w=800&q=80", order: 4 }
      ]
    };
  }

  const res = await fetch(`${API_BASE_URL}/albums/${pincode}`, fetchOptions());
  if (!res.ok) return null;
  return res.json();
};

export const getVendorAlbums = async (vendorId) => {
  const res = await fetch(`${API_BASE_URL}/vendors/${vendorId}/albums`, fetchOptions());
  if (!res.ok) return [];
  return res.json();
};

export const generatePincode = async (vendorId) => {
  const res = await fetch(`${API_BASE_URL}/albums/generate-pincode/${vendorId}`, fetchOptions());
  if (!res.ok) throw new Error("Failed to generate pincode");
  const data = await res.json();
  return data.pincode;
};

export const createAlbum = async (formData) => {
  const res = await fetch(`${API_BASE_URL}/albums`, fetchOptions({
    method: 'POST',
    body: formData
  }));
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to create album");
  }
  return res.json();
};

export const rearrangeAlbumImages = async (imagesData) => {
  const res = await fetch(`${API_BASE_URL}/albums/rearrange`, fetchOptions({
    method: 'PUT',
    body: JSON.stringify({ images: imagesData })
  }));
  if (!res.ok) throw new Error("Failed to rearrange images");
  return res.json();
};

export const addImagesToAlbum = async (pincode, formData) => {
  const res = await fetch(`${API_BASE_URL}/albums/${pincode}/images`, fetchOptions({
    method: 'PUT',
    body: formData
  }));
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to add images");
  }
  return res.json();
};

export const deleteImageFromAlbum = async (imageId) => {
  const res = await fetch(`${API_BASE_URL}/albums/images/${imageId}`, fetchOptions({
    method: 'DELETE'
  }));
  if (!res.ok) throw new Error("Failed to delete image");
  return res.json();
};

export const getVendorSubscription = async (vendorId) => {
  const res = await fetch(`${API_BASE_URL}/vendors/${vendorId}/subscription`, fetchOptions());
  if (!res.ok) return null;
  return res.json();
};

// We don't need this on the frontend anymore since it's validated on the backend too, 
// but we can keep it for pre-upload checks to avoid large payload failures.
export const validateAlbumCreation = async (vendorId, imageCount, imageSizes) => {
  const sub = await getVendorSubscription(vendorId);
  if (!sub || !sub.package) {
    return { allowed: false, reason: "No active package assigned." };
  }
  const { package: pkg, albumsToday, albumsThisMonth } = sub;

  if (imageCount > pkg.maxPagesPerAlbum) {
    return { allowed: false, reason: `Maximum ${pkg.maxPagesPerAlbum} images per album allowed on your "${pkg.name}" plan. You selected ${imageCount}.` };
  }
  if (albumsToday >= pkg.maxAlbumsPerDay) {
    return { allowed: false, reason: `Daily album limit reached (${pkg.maxAlbumsPerDay}/day on "${pkg.name}" plan). Try again tomorrow.` };
  }
  if (albumsThisMonth >= pkg.maxAlbumsPerMonth) {
    return { allowed: false, reason: `Monthly album limit reached (${pkg.maxAlbumsPerMonth}/month on "${pkg.name}" plan). Contact admin to upgrade.` };
  }
  const maxSizeBytes = pkg.maxImageSizeMB * 1024 * 1024;
  for (let i = 0; i < imageSizes.length; i++) {
    if (imageSizes[i] > maxSizeBytes) {
      const sizeMB = (imageSizes[i] / (1024 * 1024)).toFixed(1);
      return { allowed: false, reason: `Image ${i + 1} is ${sizeMB}MB, exceeding the ${pkg.maxImageSizeMB}MB limit on your "${pkg.name}" plan.` };
    }
  }
  return { allowed: true, reason: null };
};
