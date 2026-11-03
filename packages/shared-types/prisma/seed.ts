import { PrismaClient } from '@prisma/client';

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
      id: 'demo-tenant-001',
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
      id: 'demo-user-001',
      email: 'admin@demo.com',
      passwordHash: '$2a$12$YKNvmxlWpXoal/QFDvwyd.Izro.01PduQjf4RUngOVwFiFK0ReHz.',
      name: 'Admin Demo',
      role: 'SUPER_ADMIN',
      tenantId: 'demo-tenant-001',
    },
  });
  console.log('✅ User created: admin@demo.com (password: password123)');

  // ============================================
  // RESTAURANTS
  // ============================================
  const restaurantData = [
  {
    "id": "rest1",
    "name": "Tjilaki",
    "jastipFee": 35000,
    "multiple": 1,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest2",
    "name": "Tjitarum",
    "jastipFee": 35000,
    "multiple": 1,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest3",
    "name": "Warisan",
    "jastipFee": 35000,
    "multiple": 1,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest4",
    "name": "Toko Roti Merak",
    "jastipFee": 45000,
    "multiple": 3,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest5",
    "name": "Roti Macan",
    "jastipFee": 40000,
    "multiple": 1,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest6",
    "name": "Donat Subur Jaya",
    "jastipFee": 35000,
    "multiple": 6,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest7",
    "name": "Rochi",
    "jastipFee": 35000,
    "multiple": 6,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest8",
    "name": "Toko Roti Sidodadi",
    "jastipFee": 15000,
    "multiple": 2,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest9",
    "name": "Brownies Tjihapit",
    "jastipFee": 35000,
    "multiple": 1,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest10",
    "name": "Bolen Tjihapit",
    "jastipFee": 35000,
    "multiple": 1,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest11",
    "name": "BMB Canteen",
    "jastipFee": 35000,
    "multiple": 1,
    "taxService": 10,
    "taxCharge": 5,
    "available": true
  },
  {
    "id": "rest12",
    "name": "Tiramisusu",
    "jastipFee": 30000,
    "multiple": 1,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest13",
    "name": "Batagor Kahuripan",
    "jastipFee": 20000,
    "multiple": 3,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest14",
    "name": "Batagor Kingsley",
    "jastipFee": 15000,
    "multiple": 3,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest15",
    "name": "Tjuankie Stasion",
    "jastipFee": 20000,
    "multiple": 1,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest16",
    "name": "Batagor & Bakso Cuankie Serayu",
    "jastipFee": 20000,
    "multiple": 1,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest17",
    "name": "Cilok Goreng Setiabudi",
    "jastipFee": 15000,
    "multiple": 100,
    "taxService": 0,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest18",
    "name": "Saltbread",
    "jastipFee": 35000,
    "multiple": 6,
    "taxService": 10,
    "taxCharge": 0,
    "available": true
  },
  {
    "id": "rest19",
    "name": "The Deli Bakes",
    "jastipFee": 15000,
    "multiple": 3,
    "taxService": 10,
    "taxCharge": 5,
    "available": true
  }
];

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
        tenantId: 'demo-tenant-001',
      },
    });
  }
  console.log('✅ Restaurants created: 19');

  // ============================================
  // MENU CATEGORIES
  // ============================================
  const allCategories = [
  "Bolu Loyang",
  "Bolu Potong",
  "Kue Ngeprul",
  "Add on",
  "Roti Mochi",
  "Paket Roti & Minuman",
  "Roti",
  "Roti Frans",
  "Roti Tawar",
  "Bangket",
  "Pisang molen",
  "Roti Buaya",
  "Signature Brownies",
  "Add-on Topping",
  "Bolen Manis",
  "Add-on",
  "Bolen Asin",
  "Menu Porsi",
  "Vacuum Pack (5pcs)",
  "Makanan",
  "Tambahan",
  "Saltbread",
  "Cookie",
  "Bagel",
  "Brownie",
  "Egg Tart",
  "Dubai Choco Series",
  "Mochi Roll Bread",
  "Burnt Cheesecake",
  "Tiramisu",
  "Scones",
  "Minuman",
  "Canelé",
  "Kue",
  "Soft Bagels",
  "Classic Bagels",
  "Goreng",
  "Kukus",
  "Tiramisusu",
  "Brownies",
  "Roti Merak",
  "Donat"
];

  let catIndex = 0;
  for (const catName of allCategories) {
    catIndex++;
    await prisma.menuCategory.create({
      data: {
        id: 'cat-' + catIndex,
        name: catName,
        tenantId: 'demo-tenant-001',
        sortOrder: catIndex,
        isActive: true,
      },
    });
  }
  console.log('✅ Menu categories created: 42');

  // ============================================
  // MENU ITEMS
  // ============================================
  const menuData = [
  {
    "id": "m1",
    "idRestaurant": "rest1",
    "name": "Bolu Pisang Kacang",
    "description": "Bolu pisang dengan topping kacang",
    "price": 140000,
    "category": "Bolu Loyang",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m2",
    "idRestaurant": "rest1",
    "name": "Bolu Pisang Strawberry",
    "description": "Bolu pisang dengan topping strawberry",
    "price": 140000,
    "category": "Bolu Loyang",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m3",
    "idRestaurant": "rest1",
    "name": "Bolu Pisang Coklat",
    "description": "Bolu pisang dengan topping coklat",
    "price": 140000,
    "category": "Bolu Loyang",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m4",
    "idRestaurant": "rest1",
    "name": "Bolu Pisang Keju",
    "description": "Bolu pisang dengan topping keju",
    "price": 140000,
    "category": "Bolu Loyang",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m5",
    "idRestaurant": "rest1",
    "name": "Bolu Potong Cinnamon",
    "description": "Bolu potong varian cinnamon",
    "price": 25000,
    "jastipFeeSpecial": 20000,
    "category": "Bolu Potong",
    "addon": [
      "Butter Cinnamon",
      "Butter Vanilla",
      "Butter Strawberry"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m6",
    "idRestaurant": "rest1",
    "name": "Bolu Potong Vanilla",
    "description": "Bolu potong varian vanilla",
    "price": 25000,
    "category": "Bolu Potong",
    "jastipFeeSpecial": 20000,
    "addon": [
      "Butter Cinnamon",
      "Butter Vanilla",
      "Butter Strawberry"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m7",
    "idRestaurant": "rest1",
    "name": "Bolu Potong Strawberry",
    "description": "Bolu potong varian strawberry",
    "price": 25000,
    "category": "Bolu Potong",
    "jastipFeeSpecial": 20000,
    "addon": [
      "Butter Cinnamon",
      "Butter Vanilla",
      "Butter Strawberry"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m8",
    "idRestaurant": "rest1",
    "name": "Kue Ngeprul Roombutter",
    "description": "Kue ngeprul varian roombutter",
    "price": 75000,
    "category": "Kue Ngeprul",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m9",
    "idRestaurant": "rest1",
    "name": "Kue Ngeprul Cashew Nut",
    "description": "Kue ngeprul varian cashew nut",
    "price": 75000,
    "category": "Kue Ngeprul",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m10",
    "idRestaurant": "rest1",
    "name": "Kue Ngeprul Cookies & Cream",
    "description": "Kue ngeprul varian cookies & cream",
    "price": 75000,
    "category": "Kue Ngeprul",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m11",
    "idRestaurant": "rest1",
    "name": "Paperbag Kecil",
    "price": 5000,
    "category": "Add on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m12",
    "idRestaurant": "rest1",
    "name": "Paperbag Besar",
    "price": 8000,
    "category": "Add on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m13",
    "idRestaurant": "rest7",
    "name": "Peanut",
    "description": "Roti dengan cranberry dan keju",
    "price": 15000,
    "category": "Roti Mochi",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m14",
    "idRestaurant": "rest7",
    "name": "Red Bean",
    "description": "Roti dengan parmesan dan coklat",
    "price": 15000,
    "category": "Roti Mochi",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m15",
    "idRestaurant": "rest7",
    "name": "Spicy Mayo Nugget Kanzler",
    "description": "Roti dengan cranberry dan keju",
    "price": 23000,
    "category": "Roti Mochi",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m16",
    "idRestaurant": "rest7",
    "name": "Callebaut Chocolate",
    "description": "Roti dengan coklat ganda",
    "price": 23000,
    "category": "Roti Mochi",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m17",
    "idRestaurant": "rest7",
    "name": "Cranberry Creamcheese",
    "description": "Roti dengan floss original",
    "price": 22000,
    "category": "Roti Mochi",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m18",
    "idRestaurant": "rest7",
    "name": "Savory Beef",
    "description": "Roti dengan floss pedas",
    "price": 21000,
    "category": "Roti Mochi",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m19",
    "idRestaurant": "rest7",
    "name": "Paperbag kecil",
    "price": 5000,
    "category": "Add on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m20",
    "idRestaurant": "rest7",
    "name": "Paperbag besar",
    "price": 8000,
    "category": "Add on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m21",
    "idRestaurant": "rest5",
    "name": "Bundling A",
    "price": 217000,
    "addon": [
      "Ice Cafe Latte (No Sugar)",
      "Ice Pistachio Latte",
      "Es Kopi Susu Macan",
      "Es Kopi Susu Reguler",
      "Black Coffee Reguler",
      "Ice Creamy Choco Latte",
      "Ice Brown Sugar Milk Tea",
      "Ice Amber Spice"
    ],
    "category": "Paket Roti & Minuman",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m22",
    "idRestaurant": "rest5",
    "name": "Bundling B",
    "description": "2 Cranberry Creamcheese | 1 Parmesan Choco | 1 Double Choco",
    "price": 153000,
    "addon": [
      "Ice Cafe Latte (No Sugar)",
      "Ice Pistachio Latte",
      "Es Kopi Susu Macan",
      "Es Kopi Susu Reguler",
      "Black Coffee Reguler",
      "Ice Creamy Choco Latte",
      "Ice Brown Sugar Milk Tea",
      "Ice Amber Spice"
    ],
    "category": "Paket Roti & Minuman",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m23",
    "idRestaurant": "rest5",
    "name": "Bundling C",
    "description": "5 Cranberry Creamcheese",
    "price": 185000,
    "addon": [
      "Ice Cafe Latte (No Sugar)",
      "Ice Pistachio Latte",
      "Es Kopi Susu Macan",
      "Es Kopi Susu Reguler",
      "Black Coffee Reguler",
      "Ice Creamy Choco Latte",
      "Ice Brown Sugar Milk Tea",
      "Ice Amber Spice"
    ],
    "category": "Paket Roti & Minuman",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m24",
    "idRestaurant": "rest5",
    "name": "Bundling D",
    "description": "2 Parmesan Choco | 2 Double Choco",
    "price": 150000,
    "addon": [
      "Ice Cafe Latte (No Sugar)",
      "Ice Pistachio Latte",
      "Es Kopi Susu Macan",
      "Es Kopi Susu Reguler",
      "Black Coffee Reguler",
      "Ice Creamy Choco Latte",
      "Ice Brown Sugar Milk Tea",
      "Ice Amber Spice"
    ],
    "category": "Paket Roti & Minuman",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m25",
    "idRestaurant": "rest8",
    "name": "Coklat",
    "description": "Roti manis rasa coklat",
    "price": 5400,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m26",
    "idRestaurant": "rest8",
    "name": "Susu",
    "description": "Roti manis rasa susu",
    "price": 5400,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m27",
    "idRestaurant": "rest8",
    "name": "Krenten",
    "description": "Roti manis rasa krenten",
    "price": 5400,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m28",
    "idRestaurant": "rest8",
    "name": "Nanas",
    "description": "Roti manis rasa nanas",
    "price": 5500,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m29",
    "idRestaurant": "rest8",
    "name": "Horn",
    "description": "Roti manis horn",
    "price": 5400,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m30",
    "idRestaurant": "rest8",
    "name": "Keju",
    "description": "Roti manis rasa keju",
    "price": 5500,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m31",
    "idRestaurant": "rest8",
    "name": "Corned",
    "description": "Roti manis rasa corned",
    "price": 5700,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m32",
    "idRestaurant": "rest8",
    "name": "Kacang",
    "description": "Roti manis rasa kacang",
    "price": 5500,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m33",
    "idRestaurant": "rest8",
    "name": "Sarikaya",
    "description": "Roti manis rasa sarikaya",
    "price": 5700,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m34",
    "idRestaurant": "rest8",
    "name": "Jagung",
    "description": "Roti manis rasa jagung",
    "price": 5800,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m35",
    "idRestaurant": "rest8",
    "name": "Pisang",
    "description": "Roti manis rasa pisang",
    "price": 5700,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m36",
    "idRestaurant": "rest8",
    "name": "Pisang Coklat",
    "description": "Roti manis rasa pisang coklat",
    "price": 5900,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m37",
    "idRestaurant": "rest8",
    "name": "Pisang Keju",
    "description": "Roti manis rasa pisang keju",
    "price": 5900,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m38",
    "idRestaurant": "rest8",
    "name": "Horn Coklat",
    "description": "Roti manis horn coklat",
    "price": 5800,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m39",
    "idRestaurant": "rest8",
    "name": "Corned Keju",
    "description": "Roti manis corned keju",
    "price": 5800,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m40",
    "idRestaurant": "rest8",
    "name": "Coklat Keju",
    "description": "Roti manis coklat keju",
    "price": 5800,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m41",
    "idRestaurant": "rest8",
    "name": "Baso Ayam",
    "description": "Roti manis isi baso ayam",
    "price": 5800,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m42",
    "idRestaurant": "rest8",
    "name": "Baso Vegetarian",
    "description": "Roti manis isi baso vegetarian",
    "price": 5500,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m43",
    "idRestaurant": "rest8",
    "name": "Baso Sapi",
    "description": "Roti manis isi baso sapi",
    "price": 5900,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m44",
    "idRestaurant": "rest8",
    "name": "Coffemocha",
    "description": "Roti manis rasa coffemocha",
    "price": 5900,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m45",
    "idRestaurant": "rest8",
    "name": "Cinnamon",
    "description": "Roti manis rasa cinnamon",
    "price": 5900,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m46",
    "idRestaurant": "rest8",
    "name": "Blueberry",
    "description": "Roti manis rasa blueberry",
    "price": 5900,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m47",
    "idRestaurant": "rest8",
    "name": "Strawberry",
    "description": "Roti manis rasa strawberry",
    "price": 5900,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m48",
    "idRestaurant": "rest8",
    "name": "Smokedbeef Keju",
    "description": "Roti manis smokedbeef keju",
    "price": 6700,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m49",
    "idRestaurant": "rest8",
    "name": "Coffeemochaberry",
    "description": "Roti manis rasa coffeemochaberry",
    "price": 6700,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m50",
    "idRestaurant": "rest8",
    "name": "Sosis",
    "description": "Roti manis isi sosis",
    "price": 7400,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m51",
    "idRestaurant": "rest8",
    "name": "Gula Aren",
    "description": "Roti manis rasa gula aren",
    "price": 75000,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m52",
    "idRestaurant": "rest8",
    "name": "Gula Aren Keju",
    "description": "Roti manis gula aren keju",
    "price": 8500,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m53",
    "idRestaurant": "rest8",
    "name": "Limarasaa",
    "description": "Roti manis rasa limarasaa",
    "price": 29000,
    "category": "Roti",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m54",
    "idRestaurant": "rest8",
    "name": "Frans Polos",
    "description": "Roti frans polos",
    "price": 18000,
    "category": "Roti Frans",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m55",
    "idRestaurant": "rest8",
    "name": "Frans Coklat",
    "description": "Roti frans coklat",
    "price": 19000,
    "category": "Roti Frans",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m56",
    "idRestaurant": "rest8",
    "name": "Frans Keju",
    "description": "Roti frans keju",
    "price": 25000,
    "category": "Roti Frans",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m57",
    "idRestaurant": "rest8",
    "name": "Frans Mocha Coklat",
    "description": "Roti frans mocha coklat",
    "price": 25000,
    "category": "Roti Frans",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m58",
    "idRestaurant": "rest8",
    "name": "Frans Kacang Coklat",
    "description": "Roti frans kacang coklat",
    "price": 25000,
    "category": "Roti Frans",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m59",
    "idRestaurant": "rest8",
    "name": "Casino",
    "description": "Roti frans casino",
    "price": 18000,
    "category": "Roti Frans",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m60",
    "idRestaurant": "rest8",
    "name": "Tawar Besar Klasik",
    "description": "Roti tawar besar klasik",
    "price": 23500,
    "category": "Roti Tawar",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m61",
    "idRestaurant": "rest8",
    "name": "Tawar Besar Kotak",
    "description": "Roti tawar besar kotak",
    "price": 23500,
    "category": "Roti Tawar",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m62",
    "idRestaurant": "rest8",
    "name": "Tawar Kecil Klasik",
    "description": "Roti tawar kecil klasik",
    "price": 17500,
    "category": "Roti Tawar",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m63",
    "idRestaurant": "rest8",
    "name": "Bangket Polos Wijen",
    "description": "Bangket polos wijen (isi 5)",
    "price": 26500,
    "category": "Bangket",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m64",
    "idRestaurant": "rest8",
    "name": "Bangket Keju",
    "description": "Bangket keju (isi 5)",
    "price": 29000,
    "category": "Bangket",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m65",
    "idRestaurant": "rest8",
    "name": "Pisang Molen Keju (6)",
    "description": "Pisang molen keju pack isi 6",
    "price": 36000,
    "category": "Pisang molen",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m66",
    "idRestaurant": "rest8",
    "name": "Pisang Molen Keju (10)",
    "description": "Pisang molen keju pack isi 10",
    "price": 60000,
    "category": "Pisang molen",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m67",
    "idRestaurant": "rest8",
    "name": "Pisang Molen Coklat (6)",
    "description": "Pisang molen coklat pack isi 6",
    "price": 36000,
    "category": "Pisang molen",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m68",
    "idRestaurant": "rest8",
    "name": "Pisang Molen Coklat (10)",
    "description": "Pisang molen coklat pack isi 10",
    "price": 60000,
    "category": "Pisang molen",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m69",
    "idRestaurant": "rest8",
    "name": "Roti Buaya Polos",
    "description": "Roti buaya polos",
    "price": 290000,
    "category": "Roti Buaya",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m70",
    "idRestaurant": "rest8",
    "name": "Roti Buaya Coklat",
    "description": "Roti buaya coklat",
    "price": 320000,
    "category": "Roti Buaya",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m71",
    "idRestaurant": "rest8",
    "name": "Roti Buaya Keju",
    "description": "Roti buaya keju",
    "price": 350000,
    "category": "Roti Buaya",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m72",
    "idRestaurant": "rest8",
    "name": "Roti Buaya Coklat Keju",
    "description": "Roti buaya coklat keju",
    "price": 400000,
    "category": "Roti Buaya",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m73",
    "idRestaurant": "rest9",
    "name": "Original Brownies",
    "description": "Brownies original fudgy",
    "price": 80000,
    "category": "Signature Brownies",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m74",
    "idRestaurant": "rest9",
    "name": "Original Brownies Slice",
    "description": "Brownies original fudgy (per potong)",
    "price": 25000,
    "category": "Signature Brownies",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m75",
    "idRestaurant": "rest9",
    "name": "Ovomaltine Brownies",
    "description": "Brownies dengan topping ovomaltine",
    "price": 128000,
    "category": "Signature Brownies",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m76",
    "idRestaurant": "rest9",
    "name": "Ovomaltine Brownies Slice",
    "description": "Brownies dengan topping ovomaltine (per potong)",
    "price": 35000,
    "category": "Signature Brownies",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m77",
    "idRestaurant": "rest9",
    "name": "Cheese Brownies",
    "description": "Brownies dengan layer keju",
    "price": 120000,
    "category": "Signature Brownies",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m78",
    "idRestaurant": "rest9",
    "name": "Cheese Brownies Slice",
    "description": "Brownies dengan layer keju (per potong)",
    "price": 30000,
    "category": "Signature Brownies",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m79",
    "idRestaurant": "rest9",
    "name": "Pistachio Kunafa Brownies",
    "description": "Brownies dengan topping pistachio kunafa",
    "price": 145000,
    "category": "Signature Brownies",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m80",
    "idRestaurant": "rest9",
    "name": "Pistachio Kunafa Brownies Slice",
    "description": "Brownies dengan topping pistachio kunafa (per potong)",
    "price": 42000,
    "category": "Signature Brownies",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m81",
    "idRestaurant": "rest9",
    "name": "Paket 1",
    "description": "1 Crumble + 1 Es Krim (Vanilla) + 1 Pistachio Sauce",
    "price": 15000,
    "category": "Add-on Topping",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m82",
    "idRestaurant": "rest9",
    "name": "Paket 2",
    "description": "Ganache (Vanilla atau Salted Caramel atau Chocolate)",
    "addon": [
      "Vanilla",
      "Salted Caramel",
      "Chocolate"
    ],
    "price": 10000,
    "category": "Add-on Topping",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m83",
    "idRestaurant": "rest10",
    "name": "Bolen Coklat Kacang",
    "description": "Bolen manis",
    "price": 52000,
    "category": "Bolen Manis",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m84",
    "idRestaurant": "rest10",
    "name": "Bolen Krim Keju",
    "description": "Bolen manis",
    "price": 52000,
    "category": "Bolen Manis",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m85",
    "idRestaurant": "rest10",
    "name": "Bolen Pisang Keju Cokelat",
    "description": "Bolen manis",
    "price": 53000,
    "category": "Bolen Manis",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m86",
    "idRestaurant": "rest10",
    "name": "Honey Brown Butter",
    "description": "Butter Manis",
    "price": 15000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m87",
    "idRestaurant": "rest10",
    "name": "Bolen Daging Sapi Cincang",
    "description": "Bolen asin",
    "price": 58000,
    "category": "Bolen Asin",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m88",
    "idRestaurant": "rest10",
    "name": "Bolen Smoke Beef",
    "description": "Bolen asin",
    "price": 58000,
    "category": "Bolen Asin",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m89",
    "idRestaurant": "rest10",
    "name": "Creamy Garlic Butter",
    "description": "Butter Asin",
    "price": 15000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m90",
    "idRestaurant": "rest13",
    "name": "Batagor Kering",
    "price": 24000,
    "category": "Menu Porsi",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m91",
    "idRestaurant": "rest13",
    "name": "Batagor Kuah",
    "price": 24000,
    "category": "Menu Porsi",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m92",
    "idRestaurant": "rest13",
    "name": "Baso Tahu",
    "description": "Baso tahu isi 3 pcs (tahu dan siomay kukus) + bumbu kacang",
    "price": 24000,
    "category": "Menu Porsi",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m93",
    "idRestaurant": "rest13",
    "name": "Baso Goreng",
    "description": "Baso goreng isi 4 pcs + saus asam manis",
    "price": 24000,
    "category": "Menu Porsi",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m94",
    "idRestaurant": "rest13",
    "name": "Batagor/Tahu Pack",
    "description": "Batagor/tahu pack (isi 5)",
    "price": 40000,
    "category": "Vacuum Pack (5pcs)",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m95",
    "idRestaurant": "rest13",
    "name": "Pangsit Pack",
    "description": "Pangsit pack (isi 5)",
    "price": 40000,
    "category": "Vacuum Pack (5pcs)",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m96",
    "idRestaurant": "rest13",
    "name": "Siomay Goreng Pack",
    "description": "Siomay goreng pack (isi 5)",
    "price": 40000,
    "category": "Vacuum Pack (5pcs)",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m97",
    "idRestaurant": "rest13",
    "name": "Baso Goreng Pack",
    "description": "Baso goreng pack (isi 5)",
    "price": 30000,
    "category": "Vacuum Pack (5pcs)",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m98",
    "idRestaurant": "rest13",
    "name": "Baso Tahu Pack",
    "description": "Baso tahu pack (isi 5)",
    "price": 40000,
    "category": "Vacuum Pack (5pcs)",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m99",
    "idRestaurant": "rest13",
    "name": "Siomay Kukus Pack",
    "description": "Siomay kukus pack (isi 5)",
    "price": 40000,
    "category": "Vacuum Pack (5pcs)",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m100",
    "idRestaurant": "rest13",
    "name": "Dus Kecil",
    "description": "Dus kecil",
    "price": 10000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m101",
    "idRestaurant": "rest13",
    "name": "Dus Besar",
    "description": "Dus besar",
    "price": 15000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m102",
    "idRestaurant": "rest13",
    "name": "Bumbu Pecel",
    "description": "Bumbu pecel",
    "price": 6000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m103",
    "idRestaurant": "rest15",
    "name": "Cuankie SS",
    "price": 32000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m104",
    "idRestaurant": "rest15",
    "name": "Cuankie SS 1/2 Porsi",
    "price": 28000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m105",
    "idRestaurant": "rest15",
    "name": "Cuankie Polos",
    "price": 28000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m106",
    "idRestaurant": "rest15",
    "name": "Soto Mie Brisket",
    "description": "Indomie sotomie, tetelan, siomay goreng, tomat",
    "price": 28000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m107",
    "idRestaurant": "rest15",
    "name": "Indomie Goreng",
    "description": "Indomie goreng, tetelan, siomay goreng, kuah kaldu",
    "price": 23000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m108",
    "idRestaurant": "rest15",
    "name": "Baso Tahu Bandung",
    "description": "Tahu yang diisi dengan adonan bakso dan digoreng renyah",
    "price": 15000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m109",
    "idRestaurant": "rest15",
    "name": "Baso Tahu Bandung (2 Pcs)",
    "description": "Tambahan baso tahu bandung 2 pcs",
    "price": 15000,
    "category": "Tambahan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m110",
    "idRestaurant": "rest15",
    "name": "Bakso Urat Besar",
    "description": "Tambahan bakso urat besar",
    "price": 9000,
    "category": "Tambahan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m111",
    "idRestaurant": "rest15",
    "name": "Bakso Resto Polos",
    "description": "Tambahan bakso resto polos",
    "price": 5000,
    "category": "Tambahan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m112",
    "idRestaurant": "rest15",
    "name": "Siomay Goreng Tambahan",
    "description": "Tambahan siomay goreng",
    "price": 5000,
    "category": "Tambahan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m113",
    "idRestaurant": "rest15",
    "name": "Tahu Kukus Tambahan",
    "description": "Tambahan tahu kukus",
    "price": 5000,
    "category": "Tambahan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m114",
    "idRestaurant": "rest15",
    "name": "Cuankie Lidah (2 Pcs)",
    "description": "Tambahan cuanki lidah 2 pcs",
    "price": 5000,
    "category": "Tambahan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m115",
    "idRestaurant": "rest15",
    "name": "Cuankie Batagor (2 Pcs)",
    "description": "Tambahan cuanki batagor 2 pcs",
    "price": 5000,
    "category": "Tambahan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m116",
    "idRestaurant": "rest15",
    "name": "Indomie Tambahan",
    "description": "Tambahan indomie",
    "price": 8000,
    "category": "Tambahan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m117",
    "idRestaurant": "rest16",
    "name": "Batagor & Bakso Cuankie Serayu 1 Porsi",
    "description": "1 porsi isi 6 pcs",
    "price": 23000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m118",
    "idRestaurant": "rest16",
    "name": "Batagor & Bakso Cuankie Serayu 1/2 Porsi",
    "description": "1/2 porsi isi 4 pcs",
    "price": 16000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m119",
    "idRestaurant": "rest16",
    "name": "Batagor & Bakso Cuankie Serayu 1/2 Porsi (3 pcs)",
    "description": "1/2 porsi isi 3 pcs",
    "price": 12000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m120",
    "idRestaurant": "rest17",
    "name": "Cilok 7 Tusuk",
    "description": "Cilok 7 tusuk",
    "price": 14000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m121",
    "idRestaurant": "rest17",
    "name": "Cilok 10 Tusuk",
    "description": "Cilok 10 tusuk",
    "price": 20000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m122",
    "idRestaurant": "rest17",
    "name": "Cilok 15 Tusuk",
    "description": "Cilok 15 tusuk",
    "price": 28000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m123",
    "idRestaurant": "rest17",
    "name": "Cilok 20 Tusuk",
    "description": "Cilok 20 tusuk",
    "price": 37000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m124",
    "idRestaurant": "rest17",
    "name": "Cilok 25 Tusuk",
    "description": "Cilok 25 tusuk",
    "price": 45000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m125",
    "idRestaurant": "rest17",
    "name": "Cilok 30 Tusuk",
    "description": "Cilok 30 tusuk",
    "price": 55000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m126",
    "idRestaurant": "rest17",
    "name": "Cilok 50 Tusuk",
    "description": "Cilok 50 tusuk",
    "price": 90000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m127",
    "idRestaurant": "rest17",
    "name": "Cilok 28 Butir (Tanpa Tusuk)",
    "description": "Cilok 28 butir tanpa tusuk",
    "price": 14000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m128",
    "idRestaurant": "rest17",
    "name": "Cilok 40 Butir (Tanpa Tusuk)",
    "description": "Cilok 40 butir tanpa tusuk",
    "price": 20000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m129",
    "idRestaurant": "rest17",
    "name": "Cilok 60 Butir (Tanpa Tusuk)",
    "description": "Cilok 60 butir tanpa tusuk",
    "price": 28000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m130",
    "idRestaurant": "rest17",
    "name": "Cilok 80 Butir (Tanpa Tusuk)",
    "description": "Cilok 80 butir tanpa tusuk",
    "price": 37000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m131",
    "idRestaurant": "rest17",
    "name": "Cilok 100 Butir (Tanpa Tusuk)",
    "description": "Cilok 100 butir tanpa tusuk",
    "price": 45000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m132",
    "idRestaurant": "rest17",
    "name": "Cilok 120 Butir (Tanpa Tusuk)",
    "description": "Cilok 120 butir tanpa tusuk",
    "price": 55000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m133",
    "idRestaurant": "rest17",
    "name": "Cilok 200 Butir (Tanpa Tusuk)",
    "description": "Cilok 200 butir tanpa tusuk",
    "price": 90000,
    "category": "Makanan",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m134",
    "idRestaurant": "rest18",
    "name": "Plain",
    "description": "Saltbread original",
    "price": 12000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m135",
    "idRestaurant": "rest18",
    "name": "Cinnamon",
    "description": "Saltbread original",
    "price": 16000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m136",
    "idRestaurant": "rest18",
    "name": "Chocolate",
    "description": "Saltbread original",
    "price": 16000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m137",
    "idRestaurant": "rest18",
    "name": "Cheese",
    "description": "Saltbread original",
    "price": 16000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m138",
    "idRestaurant": "rest18",
    "name": "Strawberry Butter",
    "description": "Saltbread original",
    "price": 16000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m139",
    "idRestaurant": "rest18",
    "name": "Coffee Butter",
    "description": "Saltbread original",
    "price": 16000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m140",
    "idRestaurant": "rest18",
    "name": "Redbean Butter",
    "description": "Saltbread original",
    "price": 18000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m141",
    "idRestaurant": "rest18",
    "name": "Ham & Cheese",
    "description": "Saltbread original",
    "price": 18000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m142",
    "idRestaurant": "rest18",
    "name": "Garlic Creamcheese",
    "description": "Saltbread original",
    "price": 19000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m143",
    "idRestaurant": "rest18",
    "name": "Floss Mayo",
    "description": "Saltbread original",
    "price": 19000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m144",
    "idRestaurant": "rest18",
    "name": "Egg Mayo Truffle",
    "description": "Saltbread original",
    "price": 21000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m145",
    "idRestaurant": "rest18",
    "name": "Truffle Butter",
    "description": "Saltbread original",
    "price": 21000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m146",
    "idRestaurant": "rest18",
    "name": "Strawberry Creamcheese",
    "description": "Saltbread original",
    "price": 21000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m147",
    "idRestaurant": "rest18",
    "name": "Cheesecake",
    "description": "Saltbread original",
    "price": 29000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m148",
    "idRestaurant": "rest18",
    "name": "Pistachio Choco",
    "description": "Saltbread original",
    "price": 30000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m149",
    "idRestaurant": "rest18",
    "name": "Paperbag",
    "description": "Paperbag salt",
    "price": 6000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m150",
    "idRestaurant": "rest19",
    "name": "Cookies & Cream",
    "description": "Cookie rasa cookies & cream",
    "price": 25000,
    "category": "Cookie",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m151",
    "idRestaurant": "rest19",
    "name": "Matcha Lava",
    "description": "Cookie matcha lava",
    "price": 27000,
    "category": "Cookie",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m152",
    "idRestaurant": "rest19",
    "name": "Pistachio White Chocolate",
    "description": "Cookie pistachio white chocolate",
    "price": 33000,
    "category": "Cookie",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m153",
    "idRestaurant": "rest19",
    "name": "Triple Chocolate",
    "description": "Cookie triple chocolate",
    "price": 29000,
    "category": "Cookie",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m154",
    "idRestaurant": "rest19",
    "name": "White Miso Cheese",
    "description": "Cookie white miso cheese",
    "price": 27000,
    "category": "Cookie",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m155",
    "idRestaurant": "rest19",
    "name": "Bagel Korean Garlic",
    "description": "Bagel korean garlic",
    "price": 26000,
    "category": "Bagel",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m156",
    "idRestaurant": "rest19",
    "name": "Bagel Cranberry Cheese",
    "description": "Bagel cranberry cheese",
    "price": 25000,
    "category": "Bagel",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m157",
    "idRestaurant": "rest19",
    "name": "Bagel Potato Cheese",
    "description": "Bagel potato cheese",
    "price": 31000,
    "category": "Bagel",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m158",
    "idRestaurant": "rest19",
    "name": "Bagel Strawberry Marshmallow",
    "description": "Bagel strawberry marshmallow dengan strawberry jam dipping",
    "price": 29000,
    "category": "Bagel",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m159",
    "idRestaurant": "rest19",
    "name": "Bagel Creamy Truffle Mushroom",
    "description": "Bagel creamy truffle mushroom",
    "price": 30000,
    "category": "Bagel",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m160",
    "idRestaurant": "rest19",
    "name": "Original Brownies The Deli Bakes",
    "description": "Original brownies",
    "price": 29000,
    "category": "Brownie",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m161",
    "idRestaurant": "rest19",
    "name": "Cheesecake Brownies",
    "description": "Cheesecake brownies",
    "price": 30000,
    "category": "Brownie",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m162",
    "idRestaurant": "rest19",
    "name": "Dubai Choco Brownies",
    "description": "Dubai choco brownies",
    "price": 38000,
    "category": "Brownie",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m163",
    "idRestaurant": "rest19",
    "name": "Dubai Choco Brownies (8 slices pax)",
    "description": "Dubai choco brownies (8 slices pax)",
    "price": 296000,
    "category": "Brownie",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m164",
    "idRestaurant": "rest19",
    "name": "Original Egg Tart",
    "description": "Egg tart original",
    "price": 31000,
    "category": "Egg Tart",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m165",
    "idRestaurant": "rest19",
    "name": "Mochi Egg Tart",
    "description": "Egg tart mochi",
    "price": 36000,
    "category": "Egg Tart",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m166",
    "idRestaurant": "rest19",
    "name": "Dubai Choco Chewy Cookie",
    "price": 48000,
    "category": "Dubai Choco Series",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m167",
    "idRestaurant": "rest19",
    "name": "Dubai Choco Pistachio Salt Bread",
    "description": "Dubai choco pistachio salt bread",
    "price": 46000,
    "category": "Dubai Choco Series",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m168",
    "idRestaurant": "rest19",
    "name": "Dubai Choco Brownies",
    "description": "Dubai choco brownies",
    "price": 38000,
    "category": "Dubai Choco Series",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m169",
    "idRestaurant": "rest19",
    "name": "Dubai Choco Brownies (8 slices)",
    "description": "Dubai choco brownies 8 slices pack",
    "price": 296000,
    "category": "Dubai Choco Series",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m170",
    "idRestaurant": "rest19",
    "name": "Dubai Choco Mochi Cheesecake",
    "description": "Dubai choco mochi cheesecake",
    "price": 60000,
    "category": "Dubai Choco Series",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m171",
    "idRestaurant": "rest19",
    "name": "Original Salt Bread",
    "description": "Salt bread original",
    "price": 18000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m172",
    "idRestaurant": "rest19",
    "name": "Garlic Salt Bread",
    "description": "Salt bread garlic",
    "price": 18000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m173",
    "idRestaurant": "rest19",
    "name": "Garlic Salt Bread",
    "description": "Salt bread garlic",
    "price": 22000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m174",
    "idRestaurant": "rest19",
    "name": "Parmesan Salt Bread",
    "description": "Salt bread parmesan",
    "price": 23000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m175",
    "idRestaurant": "rest19",
    "name": "Tiramisu Salt Bread",
    "description": "Salt bread tiramisu",
    "price": 24000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m176",
    "idRestaurant": "rest19",
    "name": "Double Chocolate Salt Bread",
    "description": "Salt bread double chocolate",
    "price": 36000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m177",
    "idRestaurant": "rest19",
    "name": "Cheese Sausage Salt Bread",
    "description": "Salt bread cheese sausage",
    "price": 32000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m178",
    "idRestaurant": "rest19",
    "name": "Furikake Salt Bread",
    "description": "Salt bread furikake",
    "price": 32000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m179",
    "idRestaurant": "rest19",
    "name": "Cinnamon Walnut Salt Bread",
    "description": "Salt bread cinnamon walnut",
    "price": 30000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m180",
    "idRestaurant": "rest19",
    "name": "Piscok Salt Bread",
    "description": "Salt bread piscok",
    "price": 38000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m181",
    "idRestaurant": "rest19",
    "name": "Dubai Choco Salt Bread",
    "description": "Salt bread dubai choco",
    "price": 46000,
    "category": "Saltbread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m182",
    "idRestaurant": "rest19",
    "name": "Cinnamon Mochi Roll",
    "description": "Mochi roll bread cinnamon",
    "price": 27000,
    "category": "Mochi Roll Bread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m183",
    "idRestaurant": "rest19",
    "name": "Chocolate Mochi Roll",
    "description": "Mochi roll bread chocolate",
    "price": 30000,
    "category": "Mochi Roll Bread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m184",
    "idRestaurant": "rest19",
    "name": "Pistachio Mochi Roll",
    "description": "Mochi roll bread pistachio",
    "price": 33000,
    "category": "Mochi Roll Bread",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m185",
    "idRestaurant": "rest19",
    "name": "Dark Chocolate Berries",
    "price": 58000,
    "category": "Burnt Cheesecake",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m186",
    "idRestaurant": "rest19",
    "name": "White Miso Parmesan",
    "price": 54000,
    "category": "Burnt Cheesecake",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m187",
    "idRestaurant": "rest19",
    "name": "Tiramisu TDB Classic Misu",
    "price": 60000,
    "category": "Tiramisu",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m188",
    "idRestaurant": "rest19",
    "name": "Pistachio Misu",
    "price": 60000,
    "category": "Tiramisu",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m189",
    "idRestaurant": "rest19",
    "name": "Scones Plain",
    "description": "Menu dengan butter & homemade jam (harga 58K)",
    "price": 25000,
    "category": "Scones",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m190",
    "idRestaurant": "rest19",
    "name": "Scones Matcha Red Bean Butter",
    "description": "Matcha red bean butter",
    "price": 34000,
    "category": "Scones",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m191",
    "idRestaurant": "rest19",
    "name": "Scones Coffee Cream",
    "description": "Coffee cream",
    "price": 28000,
    "category": "Scones",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m192",
    "idRestaurant": "rest19",
    "name": "Scones Ham & Cheese",
    "description": "Ham & cheese",
    "price": 25000,
    "category": "Scones",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m193",
    "idRestaurant": "rest19",
    "name": "Scones Choco Chunk",
    "description": "Choco chunk",
    "price": 28000,
    "category": "Scones",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m194",
    "idRestaurant": "rest19",
    "name": "Scones Cheese Lovers",
    "description": "Cheese lovers",
    "price": 21000,
    "category": "Scones",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m195",
    "idRestaurant": "rest19",
    "name": "Scones Cranberry Cheese",
    "description": "Cranberry cheese",
    "price": 24000,
    "category": "Scones",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m196",
    "idRestaurant": "rest19",
    "name": "Scones Apple Crumble Pound",
    "description": "Apple crumble pound",
    "price": 29000,
    "category": "Scones",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m197",
    "idRestaurant": "rest19",
    "name": "Scones Milk Cream",
    "description": "Milk cream",
    "price": 28000,
    "category": "Scones",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m198",
    "idRestaurant": "rest19",
    "name": "Earl Grey Milko",
    "description": "Earl grey milko",
    "price": 31000,
    "category": "Minuman",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m199",
    "idRestaurant": "rest19",
    "name": "Canelé Classic",
    "description": "Canelé classic",
    "price": 22000,
    "category": "Canelé",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m200",
    "idRestaurant": "rest19",
    "name": "Canelé Cinnamon",
    "description": "Canelé Cinnamon",
    "price": 22000,
    "category": "Canelé",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m201",
    "idRestaurant": "rest19",
    "name": "Coconut Canelé",
    "description": "Canelé coconut",
    "price": 27000,
    "category": "Canelé",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m202",
    "idRestaurant": "rest19",
    "name": "Earl Grey Canelé",
    "description": "Canelé earl grey",
    "price": 27000,
    "category": "Canelé",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m203",
    "idRestaurant": "rest19",
    "name": "Matcha Canelé",
    "description": "Canelé matcha",
    "price": 27000,
    "category": "Canelé",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m204",
    "idRestaurant": "rest19",
    "name": "Dark Chocolate Canelé",
    "description": "Canelé dark chocolate",
    "price": 32000,
    "category": "Kue",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m205",
    "idRestaurant": "rest19",
    "name": "Blueberry Canelé",
    "description": "Canelé blueberry",
    "price": 32000,
    "category": "Canelé",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m206",
    "idRestaurant": "rest19",
    "name": "Pistachio Canelé",
    "description": "Canelé pistachio",
    "price": 42000,
    "category": "Kue",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m207",
    "idRestaurant": "rest19",
    "name": "Apple Cinnamon Roll",
    "description": "Apple cinnamon roll",
    "price": 46000,
    "category": "Kue",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m208",
    "idRestaurant": "rest19",
    "name": "Choco Lava Cake",
    "description": "Choco lava cake",
    "price": 56000,
    "category": "Kue",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m209",
    "idRestaurant": "rest19",
    "name": "Mochi Coffee Bagel",
    "description": "Bagel sandwich",
    "price": 35000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m210",
    "idRestaurant": "rest19",
    "name": "Salted Bagel",
    "description": "Bagel sandwich",
    "price": 23000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m211",
    "idRestaurant": "rest19",
    "name": "Wakame Spicy Tuna",
    "description": "Bagel sandwich",
    "price": 41000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m212",
    "idRestaurant": "rest19",
    "name": "Chocohip Soft",
    "description": "Bagel sandwich",
    "price": 25000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m213",
    "idRestaurant": "rest19",
    "name": "Cranberry Creamcheese",
    "description": "Bagel sandwich",
    "price": 28000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m214",
    "idRestaurant": "rest19",
    "name": "Soft Blueberry",
    "description": "Bagel sandwich",
    "price": 25000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m215",
    "idRestaurant": "rest19",
    "name": "Matcha Red Bean",
    "description": "Bagel sandwich",
    "price": 23000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m216",
    "idRestaurant": "rest19",
    "name": "Dubai Bagel",
    "description": "Bagel sandwich",
    "price": 45000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m217",
    "idRestaurant": "rest19",
    "name": "Sesame Bagel Soft",
    "description": "Bagel sandwich",
    "price": 48000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m218",
    "idRestaurant": "rest19",
    "name": "Pistachio Bagel",
    "description": "Bagel sandwich",
    "price": 47000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m219",
    "idRestaurant": "rest19",
    "name": "Katsuobushi Bagel",
    "description": "Bagel sandwich",
    "price": 37000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m220",
    "idRestaurant": "rest19",
    "name": "Brownies Bagel",
    "description": "Bagel sandwich",
    "price": 39000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m221",
    "idRestaurant": "rest19",
    "name": "Choco Coffee Cream",
    "description": "Bagel sandwich",
    "price": 45000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m222",
    "idRestaurant": "rest19",
    "name": "Chicken Charsiu",
    "description": "Bagel sandwich",
    "price": 45000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m223",
    "idRestaurant": "rest19",
    "name": "Jasuke",
    "description": "Bagel sandwich",
    "price": 25000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m224",
    "idRestaurant": "rest19",
    "name": "Potato Cheese",
    "description": "Bagel sandwich",
    "price": 23000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m225",
    "idRestaurant": "rest19",
    "name": "Fruits Bagel",
    "description": "Bagel sandwich",
    "price": 45000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m226",
    "idRestaurant": "rest19",
    "name": "Pretzel Bagel",
    "description": "Bagel sandwich",
    "price": 40000,
    "category": "Soft Bagels",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m227",
    "idRestaurant": "rest19",
    "name": "Multi Seed",
    "description": "Bagel sandwich",
    "price": 28000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m228",
    "idRestaurant": "rest19",
    "name": "Plain",
    "description": "Bagel sandwich",
    "price": 28000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m229",
    "idRestaurant": "rest19",
    "name": "Multi Grain",
    "description": "Bagel sandwich",
    "price": 33000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m230",
    "idRestaurant": "rest19",
    "name": "Choco",
    "description": "Bagel sandwich",
    "price": 33000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m231",
    "idRestaurant": "rest19",
    "name": "Sweet Potato",
    "description": "Bagel sandwich",
    "price": 28000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m232",
    "idRestaurant": "rest19",
    "name": "Cinnamon Raisin",
    "description": "Bagel sandwich",
    "price": 28000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m233",
    "idRestaurant": "rest19",
    "name": "Cranberry Walnut",
    "description": "Bagel sandwich",
    "price": 28000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m234",
    "idRestaurant": "rest19",
    "name": "Jalapeno Cheese",
    "description": "Bagel sandwich",
    "price": 42000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m235",
    "idRestaurant": "rest19",
    "name": "Beef Sausage Bagel",
    "description": "Bagel sandwich",
    "price": 47000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m236",
    "idRestaurant": "rest19",
    "name": "Pumpkin Spice",
    "description": "Bagel sandwich",
    "price": 28000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m237",
    "idRestaurant": "rest19",
    "name": "Wheat",
    "description": "Bagel sandwich",
    "price": 28000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m238",
    "idRestaurant": "rest19",
    "name": "Four Season Cheese",
    "description": "Bagel sandwich",
    "price": 42000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m239",
    "idRestaurant": "rest19",
    "name": "Korean Garlic Cream Cheese",
    "description": "Bagel sandwich",
    "price": 34000,
    "category": "Classic Bagels",
    "addon": [
      "The Classic Schmear",
      "Maple Schmear",
      "Blueberry Schmear",
      "Salmon",
      "Sesame Schmear",
      "Jalapeno Schmear",
      "Smoky Schmear"
    ],
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m240",
    "idRestaurant": "rest19",
    "name": "The Classic",
    "description": "Cream Bagel",
    "price": 24000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m241",
    "idRestaurant": "rest19",
    "name": "Maple",
    "description": "Cream Bagel",
    "price": 24000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m242",
    "idRestaurant": "rest19",
    "name": "Blueberry",
    "description": "Cream Bagel",
    "price": 28000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m243",
    "idRestaurant": "rest19",
    "name": "Salmon",
    "description": "Cream Bagel",
    "price": 30000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m244",
    "idRestaurant": "rest19",
    "name": "Sesame",
    "description": "Cream Bagel",
    "price": 24000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m245",
    "idRestaurant": "rest19",
    "name": "Jalapeno",
    "description": "Cream Bagel",
    "price": 24000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m246",
    "idRestaurant": "rest19",
    "name": "Smoky",
    "description": "Cream Bagel",
    "price": 24000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m247",
    "idRestaurant": "rest14",
    "name": "Batagor",
    "description": "Baso Tahu Goreng",
    "price": 22000,
    "category": "Goreng",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m248",
    "idRestaurant": "rest14",
    "name": "Siomay",
    "description": "Baso Tahu Goreng",
    "price": 22000,
    "category": "Goreng",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m249",
    "idRestaurant": "rest14",
    "name": "Baso Tahu Kukus",
    "description": "Baso Tahu Kukus",
    "price": 15400,
    "category": "Kukus",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m250",
    "idRestaurant": "rest12",
    "name": "Original",
    "description": "Tiramisusu",
    "price": 88000,
    "category": "Tiramisusu",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m251",
    "idRestaurant": "rest12",
    "name": "Cookies & Cream",
    "description": "Tiramisusu",
    "price": 88000,
    "category": "Tiramisusu",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m252",
    "idRestaurant": "rest12",
    "name": "Mathca",
    "description": "Tiramisusu",
    "price": 98000,
    "category": "Tiramisusu",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m253",
    "idRestaurant": "rest12",
    "name": "Moo-Moo Roll",
    "description": "Brownies Roll",
    "price": 78000,
    "category": "Brownies",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m254",
    "idRestaurant": "rest4",
    "name": "Keju",
    "description": "Roti Merak Keju",
    "price": 35000,
    "category": "Roti Merak",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m255",
    "idRestaurant": "rest4",
    "name": "Coklat Keju",
    "description": "Roti Merak Coklat Keju",
    "price": 35000,
    "category": "Roti Merak",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m256",
    "idRestaurant": "rest4",
    "name": "Dobel Cokelat",
    "description": "Roti Merak Dobel Cokelat",
    "price": 35000,
    "category": "Roti Merak",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m257",
    "idRestaurant": "rest4",
    "name": "Krim Keju",
    "description": "Krim Keju",
    "price": 15000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m258",
    "idRestaurant": "rest4",
    "name": "Krim Cokelat",
    "description": "Krim Cokelat",
    "price": 15000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m259",
    "idRestaurant": "rest4",
    "name": "Krim Asin",
    "description": "Krim Asin",
    "price": 15000,
    "category": "Add-on",
    "includeJastip": false,
    "available": true
  },
  {
    "id": "m260",
    "idRestaurant": "rest6",
    "name": "Donat Gula",
    "description": "Donat Gula",
    "price": 10000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m261",
    "idRestaurant": "rest6",
    "name": "Donat Kayu Manis",
    "description": "Donat Kayu Manis",
    "price": 10000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m262",
    "idRestaurant": "rest6",
    "name": "Donat Glaze Klasik",
    "description": "Donat Glaze Klasik",
    "price": 11000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m263",
    "idRestaurant": "rest6",
    "name": "Donat Matcha",
    "description": "Donat Matcha",
    "price": 15000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m264",
    "idRestaurant": "rest6",
    "name": "Donat Coklat",
    "description": "Donat Coklat",
    "price": 18000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m265",
    "idRestaurant": "rest6",
    "name": "Donat Jasmin",
    "description": "Donat Jasmin",
    "price": 16000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m266",
    "idRestaurant": "rest6",
    "name": "Donat Pistachio",
    "description": "Donat Pistachio",
    "price": 18000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m267",
    "idRestaurant": "rest6",
    "name": "Donat Frambozen",
    "description": "Donat Frambozen",
    "price": 16000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m268",
    "idRestaurant": "rest6",
    "name": "Donat Lemon",
    "description": "Donat Lemon",
    "price": 16000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m269",
    "idRestaurant": "rest6",
    "name": "Donat Keju",
    "description": "Donat Keju",
    "price": 13500,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m270",
    "idRestaurant": "rest6",
    "name": "Donat Abon",
    "description": "Donat Abon",
    "price": 15000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m271",
    "idRestaurant": "rest6",
    "name": "Donat Sapi Asap + Telur Mayo",
    "description": "Donat Sapi Asap + Telur Mayo",
    "price": 18000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m272",
    "idRestaurant": "rest6",
    "name": "Donat Mochi Coklat",
    "description": "Donat Mochi Coklat",
    "price": 18000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m273",
    "idRestaurant": "rest6",
    "name": "Donat Mochi Wijen Hitam",
    "description": "Donat Mochi Wijen Hitam",
    "price": 18000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m274",
    "idRestaurant": "rest6",
    "name": "Donat Vla Vanilla",
    "description": "Donat Vla Vanilla",
    "price": 18000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m275",
    "idRestaurant": "rest6",
    "name": "Donat Vla Coklat",
    "description": "Donat Vla Coklat",
    "price": 19500,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m276",
    "idRestaurant": "rest6",
    "name": "Donat Briocha Labu",
    "description": "Donat Briocha Labu",
    "price": 12500,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m277",
    "idRestaurant": "rest6",
    "name": "Donat Brioche Coklat",
    "description": "Donat Brioche Coklat",
    "price": 18000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m278",
    "idRestaurant": "rest6",
    "name": "Donat Brioche Matcha",
    "description": "Donat Brioche Matcha",
    "price": 18000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  },
  {
    "id": "m279",
    "idRestaurant": "rest6",
    "name": "Donat Beri & Krim Keju",
    "description": "Donat Beri & Krim Keju",
    "price": 18000,
    "category": "Donat",
    "includeJastip": true,
    "available": true
  }
];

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
        tenantId: 'demo-tenant-001',
      },
    });
  }
  console.log('✅ Menu items created: 279');

  // ============================================
  // SETTINGS
  // ============================================
  await prisma.settings.create({
    data: {
      id: 'settings-001',
      tenantId: 'demo-tenant-001',
      shopName: 'Toko Demo (Invoice Generator)',
      tagline: 'Jasa Titip Makanan',
      bankAccounts: JSON.stringify([]),
      qrisImageUrl: null,
      logoUrl: null,
      updatedAt: new Date(),
    },
  });
  console.log('✅ Settings created');

  console.log('\n🎉 Seeding completed!');
  console.log('📋 Login: admin@demo.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
