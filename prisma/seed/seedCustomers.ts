import {
  PrismaClient,
  CustomerGender,
  CustomerLevel,
  CustomerType,
  Prisma,
} from '../../node_modules/@prisma/client/tenant';

const prisma = new PrismaClient();

function pad(n: number) {
  return n.toString().padStart(2, "0");
}
// Add this above main()
const firstNames = [
  "Md",
  "Abdul",
  "Mahmud",
  "Hasan",
  "Rahman",
  "Tariq",
  "Sadia",
  "Fatima",
  "Ayesha",
  "Nusrat",
];
const lastNames = [
  "Hossain",
  "Chowdhury",
  "Ahmed",
  "Khan",
  "Islam",
  "Sultana",
  "Roy",
  "Das",
  "Karim",
  "Rahman",
];

function randomUniqueName(i: number) {
  // This ensures uniqueness even for 1000+ customers
  const first = randomFrom(firstNames);
  const last = randomFrom(lastNames);
  return `${first} ${last} ${i}`; // numeric suffix ensures uniqueness
}


function randomDOB(): string {
  // Age between 18 and 65
  const currentYear = new Date().getFullYear();
  const year = currentYear - (18 + Math.floor(Math.random() * 48));
  const month = Math.floor(Math.random() * 12) + 1; // 1-12
  const day = Math.floor(Math.random() * 28) + 1; // 1-28 to keep it simple
  // Return in DD-MM-YYYY to align with API validation
  return `${pad(day)}-${pad(month)}-${year}`;
}

function randomDate(): string {
  const currentYear = new Date().getFullYear();
  const year = currentYear - Math.floor(Math.random() * 10); // Within last 10 years
  const month = Math.floor(Math.random() * 12) + 1;
  const day = Math.floor(Math.random() * 28) + 1;
  return `${year}-${pad(month)}-${pad(day)}`;
}

function generateCustomFields(
  isMarried: boolean,
): Prisma.InputJsonValue | null {
  const customFields: Record<string, string | number | boolean> = {};

  // Add marriage anniversary if married (80% chance)
  if (isMarried && Math.random() < 0.8) {
    customFields.marriageAnniversary = randomDate();
  }

  // Add spouse name if married (70% chance)
  if (isMarried && Math.random() < 0.7) {
    const spouseFirstName = randomFrom(firstNames);
    const spouseLastName = randomFrom(lastNames);
    customFields.spouseName = `${spouseFirstName} ${spouseLastName}`;
  }

  // Add referral source (50% chance)
  if (Math.random() < 0.5) {
    const referralSources = [
      "Facebook",
      "Instagram",
      "Friend",
      "Website",
      "Walk-in",
      "Google",
      "WhatsApp",
    ];
    customFields.referralSource = randomFrom(referralSources);
  }

  // Add preferred contact time (40% chance)
  if (Math.random() < 0.4) {
    const contactTimes = ["Morning", "Afternoon", "Evening", "Anytime"];
    customFields.preferredContactTime = randomFrom(contactTimes);
  }

  // Add occupation details (30% chance)
  if (Math.random() < 0.3) {
    const companies = [
      "ABC Corp",
      "XYZ Ltd",
      "Tech Solutions",
      "Global Services",
      "Local Business",
    ];
    customFields.companyName = randomFrom(companies);
  }

  // Add number of children if married (60% chance)
  if (isMarried && Math.random() < 0.6) {
    customFields.numberOfChildren = Math.floor(Math.random() * 4); // 0-3 children
  }

  // Add social media handle (25% chance)
  if (Math.random() < 0.25) {
    customFields.facebookProfile = `https://facebook.com/user${Math.floor(Math.random() * 100000)}`;
  }

  // Add notes (20% chance)
  if (Math.random() < 0.2) {
    const notes = [
      "VIP customer, handle with care",
      "Prefers phone calls over messages",
      "Interested in premium products",
      "Budget-conscious buyer",
      "Repeat customer",
      "Referred by existing customer",
    ];
    customFields.notes = randomFrom(notes);
  }

  // Return null if no custom fields were added (to test null case)
  return Object.keys(customFields).length > 0 ? customFields : null;
}

function randomFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeBDPhone(i: number): string {
  // Valid BD format per API: ^(\+8801|01)[0-9]{9}$
  // We'll generate 01XXXXXXXXX with uniqueness across this run using index offset
  // Base: 017 + 8 digits spread by index
  const base = 1700000000; // 10 digits after leading 0
  const num = base + i; // ensure unique in this run
  return `0${num}`; // results in 11 digits starting with 01...
}

async function main() {
  const isProd = process.env.NODE_ENV === "production";
  const allowProd = process.env.ALLOW_SEED_CUSTOMERS_IN_PROD === "true";
  if (isProd && !allowProd) {
    console.error(
      "❌ Refusing to seed customers in production. Set ALLOW_SEED_CUSTOMERS_IN_PROD=true to override.",
    );
    return;
  }

  const COUNT = Number(process.env.CUSTOMER_COUNT || 90);
  const RESET = process.env.SEED_CUSTOMERS_RESET === "true";

  if (RESET) {
    console.log("♻️  Clearing existing customers...");
    await prisma.customer.deleteMany();
  } else {
    const existing = await prisma.customer.count();
    if (existing > 0) {
      console.log(
        `ℹ️  Found ${existing} existing customers. Skipping customer seeding. Use SEED_CUSTOMERS_RESET=true to reseed.`,
      );
      return;
    }
  }

  const professions = [
    "Engineer",
    "Teacher",
    "Doctor",
    "Student",
    "Freelancer",
    "Business Owner",
    "Sales Executive",
  ] as const;

  const genders: readonly CustomerGender[] = [
    CustomerGender.MALE,
    CustomerGender.FEMALE,
    CustomerGender.NOT_SPECIFIED,
  ];

  const levels: readonly CustomerLevel[] = [
    CustomerLevel.BRONZE_PENDING,
    CustomerLevel.SILVER,
    CustomerLevel.GOLD,
    CustomerLevel.PLATINUM,
  ];

  const types: readonly CustomerType[] = [
    CustomerType.NEW_CUSTOMER,
    CustomerType.ASSIGNED,
    CustomerType.UNASSIGNED,
    CustomerType.DRAFTED,
    CustomerType.FAKE_CUSTOMER,
    CustomerType.BLOCKED,
    CustomerType.FACEBOOK_LEAD,
    CustomerType.WEBSITE_LEAD,
    CustomerType.IMPORTED,
    CustomerType.WALK_IN,
  ];

  // Helper function to generate sequential customerId
  async function generateCustomerId(): Promise<string> {
    const lastCustomer = await prisma.customer.findFirst({
      where: {
        customerId: {
          startsWith: "OPTC-",
        },
      },
      orderBy: {
        customerId: "desc",
      },
      select: {
        customerId: true,
      },
    });

    if (!lastCustomer || !lastCustomer.customerId) {
      return "OPTC-000001";
    }

    const lastNumber = parseInt(lastCustomer.customerId.split("-")[1]);
    const newNumber = lastNumber + 1;
    return `OPTC-${newNumber.toString().padStart(6, "0")}`;
  }

  // Create customers one by one to generate sequential custom IDs
  console.log(`Creating ${COUNT} customers with custom IDs...`);
  let createdCount = 0;

  for (let i = 0; i < COUNT; i++) {
    const idx = i + COUNT;
    const phone = makeBDPhone(idx);
    
    // Check if phone already exists
    const existingCustomer = await prisma.customer.findUnique({
      where: { phone },
    });

    if (existingCustomer) {
      continue;
    }

    const customerId = await generateCustomerId();
    const isMarried = Math.random() < 0.5;
    const customFields = generateCustomFields(isMarried);

    await prisma.customer.create({
      data: {
        customerId: customerId,
        name: randomUniqueName(idx),
        phone: phone,
        date_of_birth: randomDOB(),
        profession: randomFrom(professions),
        isMarried: isMarried,
        gender: randomFrom(genders),
        customerLevel: randomFrom(levels),
        customerType: randomFrom(types),
        customFields: customFields ?? Prisma.JsonNull,
      },
    });

    createdCount++;

    // Show progress every 10 customers or at the end
    if (createdCount % 10 === 0 || createdCount === COUNT) {
      console.log(`  Progress: ${createdCount}/${COUNT} customers created`);
    }
  }

  console.log(
    `✅ ${createdCount} customers added successfully with custom IDs (OPTC-XXXXXX)!`,
  );
}

main()
  .catch((err) => {
    console.error("❌ Customer seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
