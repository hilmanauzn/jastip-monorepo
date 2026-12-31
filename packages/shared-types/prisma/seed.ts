import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const BASE_DOMAIN = process.env.PLATFORM_BASE_DOMAIN || 'localhost';
// bcrypt hash for "password123"
const PASSWORD_HASH = '$2a$12$YKNvmxlWpXoal/QFDvwyd.Izro.01PduQjf4RUngOVwFiFK0ReHz.';

async function main() {
  console.log('🌱 Seeding platform jastip demo data...');

  // Clear in dependency order (children first).
  await prisma.orderStatusHistory.deleteMany();
  await prisma.proofOfPurchase.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.receipt.deleteMany();
  await prisma.resiTracking.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.tenantMenu.deleteMany();
  await prisma.menu.deleteMany();
  await prisma.store.deleteMany();
  await prisma.qrisAccount.deleteMany();
  await prisma.settlementAccount.deleteMany();
  await prisma.tenantMembership.deleteMany();
  await prisma.domain.deleteMany();
  await prisma.user.deleteMany();
  await prisma.tenant.deleteMany();

  const superAdmin = await prisma.user.create({
    data: {
      email: 'superadmin@jastip.test',
      passwordHash: PASSWORD_HASH,
      name: 'Super Admin',
      phone: '+6281100000001',
      platformRole: 'SUPER_ADMIN',
      status: 'ACTIVE',
    },
  });

  const adminDemo = await prisma.user.create({
    data: {
      email: 'admin@demo.com',
      passwordHash: PASSWORD_HASH,
      name: 'Admin Demo',
      phone: '+6281100000002',
      platformRole: 'MEMBER',
    },
  });

  const adminTwo = await prisma.user.create({
    data: {
      email: 'admin@demo2.com',
      passwordHash: PASSWORD_HASH,
      name: 'Admin Demo Dua',
      phone: '+6281100000003',
      platformRole: 'MEMBER',
    },
  });

  const reJastiper = await prisma.user.create({
    data: {
      email: 'rejastiper@demo.com',
      passwordHash: PASSWORD_HASH,
      name: 'Re-Jastiper Demo',
      phone: '+6281100000004',
      platformRole: 'MEMBER',
    },
  });

  const demo = await prisma.tenant.create({
    data: {
      name: 'Jastip Viral Bandung',
      slug: 'demo',
      status: 'ACTIVE',
      description: 'Titip makanan viral Bandung, diambil langsung dari toko.',
      primaryColor: '#0f766e',
      contactWhatsapp: '+6281234567890',
      jastipFeePerItem: 5000,
      allowManualAssign: true,
      allowPoolClaim: true,
      createdByUserId: superAdmin.id,
    },
  });

  const demoTwo = await prisma.tenant.create({
    data: {
      name: 'Oleh-Oleh Bandung',
      slug: 'demo-2',
      status: 'ACTIVE',
      description: 'Jastip oleh-oleh khas Bandung.',
      primaryColor: '#c2410c',
      contactWhatsapp: '+6281234567891',
      jastipFeePerItem: 3000,
      allowManualAssign: true,
      allowPoolClaim: true,
      createdByUserId: superAdmin.id,
    },
  });

  await prisma.domain.createMany({
    data: [
      {
        tenantId: demo.id,
        hostname: `demo.${BASE_DOMAIN}`,
        type: 'PLATFORM_SUBDOMAIN',
        isPrimary: true,
        status: 'ACTIVE',
        verifiedAt: new Date(),
      },
      {
        tenantId: demoTwo.id,
        hostname: `demo-2.${BASE_DOMAIN}`,
        type: 'PLATFORM_SUBDOMAIN',
        isPrimary: true,
        status: 'ACTIVE',
        verifiedAt: new Date(),
      },
    ],
  });

  await prisma.tenantMembership.createMany({
    data: [
      { tenantId: demo.id, userId: adminDemo.id, role: 'ADMIN_JASTIPER', status: 'ACTIVE', createdByUserId: superAdmin.id },
      { tenantId: demoTwo.id, userId: adminTwo.id, role: 'ADMIN_JASTIPER', status: 'ACTIVE', createdByUserId: superAdmin.id },
      { tenantId: demo.id, userId: reJastiper.id, role: 'RE_JASTIPER', status: 'ACTIVE', createdByUserId: adminDemo.id },
      { tenantId: demoTwo.id, userId: reJastiper.id, role: 'RE_JASTIPER', status: 'ACTIVE', createdByUserId: adminTwo.id },
    ],
  });

  const storeOne = await prisma.store.create({
    data: {
      name: 'Tjilaki',
      slug: 'tjilaki',
      description: 'Makanan khas Sunda',
      address: 'Jl. Braga, Bandung',
      createdByUserId: superAdmin.id,
    },
  });
  const storeTwo = await prisma.store.create({
    data: {
      name: 'Mie Gacoan',
      slug: 'mie-gacoan',
      description: 'Mie pedas favorit',
      address: 'Jl. Dago, Bandung',
      createdByUserId: superAdmin.id,
    },
  });

  const g1 = await prisma.menu.create({
    data: {
      scope: 'GLOBAL',
      storeId: storeOne.id,
      name: 'Nasi Ayam Sambal Ijo',
      description: 'Nasi ayam dengan sambal ijo khas Tjilaki',
      category: 'Makanan',
      price: 20000,
      createdByUserId: superAdmin.id,
    },
  });
  const g2 = await prisma.menu.create({
    data: {
      scope: 'GLOBAL',
      storeId: storeOne.id,
      name: 'Es Teh Manis',
      description: 'Es teh manis segar',
      category: 'Minuman',
      price: 5000,
      createdByUserId: superAdmin.id,
    },
  });
  const g3 = await prisma.menu.create({
    data: {
      scope: 'GLOBAL',
      storeId: storeTwo.id,
      name: 'Mie Pedas Level 3',
      description: 'Mie pedas level 3',
      category: 'Makanan',
      price: 15000,
      createdByUserId: superAdmin.id,
    },
  });
  const g4 = await prisma.menu.create({
    data: {
      scope: 'GLOBAL',
      storeId: storeTwo.id,
      name: 'Dimsum Ayam',
      description: 'Dimsum ayam isi 4',
      category: 'Camilan',
      price: 10000,
      createdByUserId: superAdmin.id,
    },
  });

  const custom = await prisma.menu.create({
    data: {
      scope: 'TENANT_CUSTOM',
      tenantId: demo.id,
      name: 'Paket Oleh-Oleh Bandung',
      description: 'Paket oleh-oleh pilihan tenant',
      category: 'Paket',
      price: 35000,
      createdByUserId: adminDemo.id,
    },
  });

  await prisma.tenantMenu.createMany({
    data: [
      { tenantId: demo.id, menuId: g1.id, isAvailable: true, sortOrder: 1 },
      { tenantId: demo.id, menuId: g2.id, isAvailable: true, sortOrder: 2 },
      { tenantId: demo.id, menuId: g3.id, isAvailable: true, sortOrder: 3 },
      { tenantId: demo.id, menuId: g4.id, isAvailable: true, sortOrder: 4 },
      { tenantId: demo.id, menuId: custom.id, isAvailable: true, sortOrder: 5 },
      { tenantId: demoTwo.id, menuId: g3.id, isAvailable: true, sortOrder: 1 },
      { tenantId: demoTwo.id, menuId: g4.id, isAvailable: true, sortOrder: 2 },
    ],
  });

  await prisma.qrisAccount.create({
    data: {
      tenantId: demo.id,
      label: 'QRIS Utama',
      merchantName: 'Jastip Viral Bandung',
      qrisImageUrl: '/files/public/seed-qris-demo.png',
      isActive: true,
      createdByUserId: adminDemo.id,
    },
  });
  await prisma.qrisAccount.create({
    data: {
      tenantId: demoTwo.id,
      label: 'QRIS Utama',
      merchantName: 'Oleh-Oleh Bandung',
      qrisImageUrl: '/files/public/seed-qris-demo2.png',
      isActive: true,
      createdByUserId: adminTwo.id,
    },
  });

  await prisma.customer.create({
    data: {
      tenantId: demo.id,
      name: 'Customer Demo',
      phone: '+6281234567890',
      email: 'customer@demo.com',
      passwordHash: PASSWORD_HASH,
    },
  });

  console.log('✅ Seed selesai');
  console.log('   Super Admin : superadmin@jastip.test / password123');
  console.log('   Admin Demo  : admin@demo.com / password123 (tenant demo)');
  console.log('   Re-Jastiper : rejastiper@demo.com / password123 (tenant demo & demo-2)');
  console.log('   Customer    : customer@demo.com / password123 (tenant demo)');
}

main()
  .catch((error) => {
    console.error('Seed gagal:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
