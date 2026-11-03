const fs = require('fs');
const path = require('path');

const invoiceDataPath = path.resolve(
  'C:/Users/Hilman Auzan/Documents/invoice-generator/data/index.ts'
);

const content = fs.readFileSync(invoiceDataPath, 'utf8');

// Extract restaurantData array - find start and end positions
const restStart = content.indexOf('export const restaurantData: RestaurantItem[] = [');
const restEnd = content.indexOf('\n];', restStart);
if (restStart === -1 || restEnd === -1) {
  console.error('❌ Could not find restaurantData block');
  process.exit(1);
}
const restaurantBlock = content.substring(restStart, restEnd + 3);

console.log(`📦 Restaurant block length: ${restaurantBlock.length}`);

// Parse restaurants - find all { ... } blocks
const restaurants = [];
const lines = restaurantBlock.split('\n');
let currentRest = null;

for (let line of lines) {
  const trimmed = line.trim();
  
  if (trimmed === '{') {
    currentRest = {};
    continue;
  }
  
  if (currentRest) {
    const idMatch = trimmed.match(/^id:\s*"([^"]+)"/);
    const nameMatch = trimmed.match(/^name:\s*"([^"]+)"/);
    const jastipFeeMatch = trimmed.match(/jastipFee:\s*(\d+)/);
    const multipleMatch = trimmed.match(/multiple:\s*(\d+)/);
    const taxServiceMatch = trimmed.match(/taxService:\s*(\d+)/);
    const taxChargeMatch = trimmed.match(/taxCharge:\s*(\d+)/);
    const availableMatch = trimmed.match(/available:\s*(true|false)/);

    if (idMatch) currentRest.id = idMatch[1];
    if (nameMatch) currentRest.name = nameMatch[1];
    if (jastipFeeMatch) currentRest.jastipFee = parseInt(jastipFeeMatch[1]);
    if (multipleMatch) currentRest.multiple = parseInt(multipleMatch[1]);
    if (taxServiceMatch) currentRest.taxService = parseInt(taxServiceMatch[1]);
    if (taxChargeMatch) currentRest.taxCharge = parseInt(taxChargeMatch[1]);
    if (availableMatch) currentRest.available = availableMatch[1] === 'true';

    if (trimmed === '},' || trimmed === '}') {
      if (currentRest.id && currentRest.name) {
        restaurants.push(currentRest);
      }
      currentRest = null;
    }
  }
}

console.log(`📦 Found ${restaurants.length} restaurants`);

// Extract menuData array
const menuStart = content.indexOf('export const menuData: MenuItem[] = [');
const menuEnd = content.indexOf('\n];', menuStart);
if (menuStart === -1 || menuEnd === -1) {
  console.error('❌ Could not find menuData block');
  process.exit(1);
}
const menuBlock = content.substring(menuStart, menuEnd + 3);

console.log(`🍞 Menu block length: ${menuBlock.length}`);

// Parse menu items
const menuItems = [];
const menuLines = menuBlock.split('\n');
let currentItem = null;
let inAddon = false;

for (let line of menuLines) {
  const trimmed = line.trim();
  
  if (!trimmed) continue;
  
  if (trimmed === '{') {
    currentItem = {};
    continue;
  }
  
  if (currentItem) {
    const idMatch = trimmed.match(/^id:\s*"([^"]+)"/);
    const idRestaurantMatch = trimmed.match(/^idRestaurant:\s*"([^"]+)"/);
    const nameMatch = trimmed.match(/^name:\s*"([^"]+)"/);
    const descriptionMatch = trimmed.match(/^description:\s*"([^"]*)"/);
    const priceMatch = trimmed.match(/^price:\s*(\d+)/);
    const categoryMatch = trimmed.match(/^category:\s*"([^"]+)"/);
    const includeJastipMatch = trimmed.match(/^includeJastip:\s*(true|false)/);
    const jastipFeeSpecialMatch = trimmed.match(/^jastipFeeSpecial:\s*(\d+)/);
    const availableMatch = trimmed.match(/^available:\s*(true|false)/);

    if (idMatch) currentItem.id = idMatch[1];
    if (idRestaurantMatch) currentItem.idRestaurant = idRestaurantMatch[1];
    if (nameMatch) currentItem.name = nameMatch[1];
    if (descriptionMatch) currentItem.description = descriptionMatch[1];
    if (priceMatch) currentItem.price = parseInt(priceMatch[1]);
    if (categoryMatch) currentItem.category = categoryMatch[1];
    if (includeJastipMatch) currentItem.includeJastip = includeJastipMatch[1] === 'true';
    if (jastipFeeSpecialMatch) currentItem.jastipFeeSpecial = parseInt(jastipFeeSpecialMatch[1]);
    if (availableMatch) currentItem.available = availableMatch[1] === 'true';

    const addonMatch = trimmed.match(/^addon:\s*\[/);
    if (addonMatch) {
      currentItem.addon = [];
      inAddon = true;
      const remaining = trimmed.substring(addonMatch.index + addonMatch[0].length);
      const closeBracket = remaining.indexOf(']');
      if (closeBracket !== -1) {
        const addonContent = remaining.substring(0, closeBracket);
        const addonItems = addonContent.split(',').map(s => s.trim().replace(/^"|"$/g, '')).filter(s => s);
        currentItem.addon = addonItems;
        inAddon = false;
      }
      continue;
    }

    if (inAddon) {
      const addonItemMatch = trimmed.match(/^\s*"([^"]+)"/);
      if (addonItemMatch) {
        currentItem.addon.push(addonItemMatch[1]);
      }
      if (trimmed.includes(']')) {
        inAddon = false;
      }
      continue;
    }

    if (trimmed === '},' || trimmed === '}') {
      if (currentItem.id && currentItem.idRestaurant) {
        menuItems.push(currentItem);
      }
      currentItem = null;
      inAddon = false;
      continue;
    }
  }
}

console.log(`🍞 Found ${menuItems.length} menu items`);

// Count per restaurant
const counts = {};
menuItems.forEach(m => {
  counts[m.idRestaurant] = (counts[m.idRestaurant] || 0) + 1;
});
console.log('📊 Menu items per restaurant:');
Object.entries(counts).sort((a, b) => b[1] - a[1]).forEach(([rest, count]) => {
  console.log(`   ${rest}: ${count} items`);
});

// Generate seed.ts
const tenantId = 'demo-tenant-001';
const userId = 'demo-user-001';
const passwordHash = '$2a$12$YKNvmxlWpXoal/QFDvwyd.Izro.01PduQjf4RUngOVwFiFK0ReHz.';

const allCategories = [...new Set(menuItems.map(m => m.category))];

let seedContent = `import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database with invoice-generator mock data...');

  // Clean up existing data
  await prisma.orderItem.deleteMany();
  await prisma.orderRestaurantFee.deleteMany();
  await prisma.order.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.menuCategory.deleteMany();
  await prisma.restaurant.deleteMany();
  await prisma.jastipOverride.deleteMany();
  await prisma.jastipRuleTier.deleteMany();
  await prisma.jastipRuleTenant.deleteMany();
  await prisma.jastipRuleGlobal.deleteMany();
  await prisma.settings.deleteMany();
  await prisma.user.deleteMany();
  await prisma.tenant.deleteMany();

  // ============================================
  // TENANT
  // ============================================
  const tenant = await prisma.tenant.create({
    data: {
      id: '${tenantId}',
      name: 'Toko Demo (Invoice Generator)',
      slug: 'demo',
      domain: null,
      settings: JSON.stringify({ theme: 'blue', currency: 'IDR' }),
      isActive: true,
    },
  });
  console.log('✅ Tenant created:', tenant.name);

  // ============================================
  // GLOBAL JASTIP RULE
  // ============================================
  await prisma.jastipRuleGlobal.create({
    data: {
      id: 'global-rule-001',
      type: 'PER_MULTIPLE',
      multiple: 6,
      fee: 15000,
      appliesTo: 'INCLUDE_JASTIP',
      minOrderQty: 1,
      maxFee: null,
      isActive: true,
    },
  });
  console.log('✅ Global jastip rule created');

  // ============================================
  // USERS
  // ============================================
  await prisma.user.create({
    data: {
      id: '${userId}',
      email: 'admin@demo.com',
      passwordHash: '${passwordHash}',
      name: 'Admin Demo',
      role: 'SUPER_ADMIN',
      tenantId: '${tenantId}',
    },
  });
  console.log('✅ User created: admin@demo.com (password: password123)');

  // ============================================
  // RESTAURANTS
  // ============================================
  const restaurantData = ${JSON.stringify(restaurants, null, 2)};

  for (const rest of restaurantData) {
    await prisma.restaurant.create({
      data: {
        id: rest.id,
        name: rest.name,
        jastipFee: rest.jastipFee,
        multiple: rest.multiple,
        taxService: rest.taxService,
        taxCharge: rest.taxCharge,
        isActive: rest.available,
        tenantId: '${tenantId}',
      },
    });
  }
  console.log('✅ Restaurants created: ${restaurants.length}');

  // ============================================
  // MENU CATEGORIES
  // ============================================
  const allCategories = ${JSON.stringify(allCategories, null, 2)};

  let catIndex = 0;
  for (const catName of allCategories) {
    catIndex++;
    await prisma.menuCategory.create({
      data: {
        id: 'cat-' + catIndex,
        name: catName,
        tenantId: '${tenantId}',
        sortOrder: catIndex,
        isActive: true,
      },
    });
  }
  console.log('✅ Menu categories created: ${allCategories.length}');

  // ============================================
  // MENU ITEMS
  // ============================================
  const menuData = ${JSON.stringify(menuItems, null, 2)};

  for (const item of menuData) {
    await prisma.menuItem.create({
      data: {
        id: item.id,
        externalId: item.id,
        restaurantId: item.idRestaurant,
        name: item.name,
        description: item.description || null,
        price: item.price,
        category: item.category,
        includeJastip: item.includeJastip !== false,
        jastipFeeSpecial: item.jastipFeeSpecial || null,
        addons: JSON.stringify(item.addon || []),
        imageUrl: null,
        isAvailable: item.available !== false,
        sortOrder: 0,
        tenantId: '${tenantId}',
      },
    });
  }
  console.log('✅ Menu items created: ${menuItems.length}');

  // ============================================
  // SETTINGS
  // ============================================
  await prisma.settings.create({
    data: {
      id: 'settings-001',
      tenantId: '${tenantId}',
      shopName: 'Toko Demo (Invoice Generator)',
      tagline: 'Jasa Titip Makanan',
      bankAccounts: JSON.stringify([]),
      qrisImageUrl: null,
      logoUrl: null,
      updatedAt: new Date(),
    },
  });
  console.log('✅ Settings created');

  console.log('\\n🎉 Seeding completed!');
  console.log('📋 Login: admin@demo.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.\$disconnect();
  });
`;

const outputPath = path.join('packages/shared-types/prisma/seed.ts');
fs.writeFileSync(outputPath, seedContent, 'utf8');
console.log(`\\n✅ Seed file written to: ${outputPath}`);
console.log(`   Restaurants: ${restaurants.length}`);
console.log(`   Menu items: ${menuItems.length}`);
console.log(`   Categories: ${allCategories.length}`);
