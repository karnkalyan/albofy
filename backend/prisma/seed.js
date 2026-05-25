import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const SEED_PACKAGES = [
  {
    packageId: "pkg_starter",
    name: "Starter",
    maxPagesPerAlbum: 8,
    maxAlbumsPerDay: 2,
    maxAlbumsPerMonth: 10,
    maxImageSizeMB: 3,
    albumValidityDays: 30,
    price: "$19/mo",
    isActive: true,
  },
  {
    packageId: "pkg_professional",
    name: "Professional",
    maxPagesPerAlbum: 25,
    maxAlbumsPerDay: 10,
    maxAlbumsPerMonth: 100,
    maxImageSizeMB: 10,
    albumValidityDays: 90,
    price: "$49/mo",
    isActive: true,
  },
  {
    packageId: "pkg_enterprise",
    name: "Enterprise",
    maxPagesPerAlbum: 100,
    maxAlbumsPerDay: 50,
    maxAlbumsPerMonth: 500,
    maxImageSizeMB: 25,
    albumValidityDays: 365,
    price: "$99/mo",
    isActive: true,
  }
];

const SEED_VENDORS = [
  {
    vendorId: "vendor_aura",
    username: "vendor1",
    password: "vendor123",
    name: "Aura Wedding Photography",
    logoUrl: "https://images.unsplash.com/photo-1543087903-1ac2ec7aa8c5?q=80&w=200&auto=format&fit=crop",
    themeColor: "#b89047",
    address: "742 Royal Gardens, Suite 400, San Francisco CA",
    contactPhone: "+1 (555) 987-6543",
    promotionalText: "Capturing your timeless love stories with elegance and classic luxury.",
    packageId: "pkg_professional"
  },
  {
    vendorId: "vendor_wanderlust",
    username: "vendor2",
    password: "vendor123",
    name: "Wanderlust Adventure Media",
    logoUrl: "https://images.unsplash.com/photo-1533105079780-92b9be482077?q=80&w=200&auto=format&fit=crop",
    themeColor: "#0d9488",
    address: "101 Trailhead Pass, Denver CO",
    contactPhone: "+1 (555) 246-8100",
    promotionalText: "Bringing your wild outdoor adventures, mountain climbs, and scenic travels to life.",
    packageId: "pkg_starter"
  },
  {
    vendorId: "vendor_pixel",
    username: "vendor3",
    password: "vendor123",
    name: "Pixel Family Portraits",
    logoUrl: "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?q=80&w=200&auto=format&fit=crop",
    themeColor: "#ec4899",
    address: "404 Meadow Lane, Seattle WA",
    contactPhone: "+1 (555) 135-7924",
    promotionalText: "Preserving your candid family milestones, giggles, and precious everyday memories.",
    packageId: "pkg_enterprise"
  }
];

const SEED_ALBUMS = [
  {
    pincode: "AUR001",
    vendorId: "vendor_aura",
    customerName: "Sarah & David Wedding",
    createdAt: new Date("2026-05-01T10:00:00Z"),
    expiresAt: new Date("2026-07-30T10:00:00Z"),
    images: [
      "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1583939003579-730e3918a45a?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1535254973040-607b474cb50d?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1519225495810-7512c696505a?q=80&w=1200&auto=format&fit=crop"
    ]
  },
  {
    pincode: "WAN001",
    vendorId: "vendor_wanderlust",
    customerName: "Swiss Alps Exploration 2026",
    createdAt: new Date("2026-05-10T12:00:00Z"),
    expiresAt: new Date("2026-06-09T12:00:00Z"),
    images: [
      "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1533105079780-92b9be482077?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1509316975850-ff9c5edd0cd9?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1483168527879-c66136b56105?q=80&w=1200&auto=format&fit=crop"
    ]
  },
  {
    pincode: "PIX001",
    vendorId: "vendor_pixel",
    customerName: "The Henderson Family Session",
    createdAt: new Date("2026-05-20T08:00:00Z"),
    expiresAt: new Date("2027-05-20T08:00:00Z"),
    images: [
      "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1489710437720-ebb67ec84dd2?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1536640717463-7910cc912b50?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1543466835-00a7907e9de1?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1513151233558-d860c5398176?q=80&w=1200&auto=format&fit=crop"
    ]
  }
];

async function main() {
  console.log('Starting seed...');

  // Clear existing
  await prisma.admin.deleteMany();
  await prisma.image.deleteMany();
  await prisma.album.deleteMany();
  await prisma.vendor.deleteMany();
  await prisma.package.deleteMany();

  // Create Admin
  const adminHashedPassword = await bcrypt.hash('superadmin123', 10);
  await prisma.admin.create({
    data: {
      username: 'superadmin',
      password: adminHashedPassword
    }
  });
  console.log('Admin seeded');

  // Create Packages
  for (const pkg of SEED_PACKAGES) {
    await prisma.package.create({ data: pkg });
  }
  console.log('Packages seeded');

  // Create Vendors
  for (const vendor of SEED_VENDORS) {
    const hashedPassword = await bcrypt.hash(vendor.password, 10);
    await prisma.vendor.create({
      data: {
        ...vendor,
        password: hashedPassword
      }
    });
  }
  console.log('Vendors seeded');

  // Create Albums
  for (const album of SEED_ALBUMS) {
    const { images, ...albumData } = album;
    await prisma.album.create({
      data: {
        ...albumData,
        images: {
          create: images.map((url, i) => ({ url: url, order: i }))
        }
      }
    });
  }
  console.log('Albums seeded');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
