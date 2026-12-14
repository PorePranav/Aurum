import 'dotenv/config';
import bcrypt from 'bcryptjs';

import { prisma } from '../src/utils/prisma';

const DEFAULT_CATEGORIES = [
  'Food & Dining',
  'Groceries',
  'Transport',
  'Fuel',
  'Rent',
  'Bills & Utilities',
  'Shopping',
  'Health',
  'Entertainment',
  'Travel',
  'Education',
  'Personal Care',
  'Gifts & Donations',
  'Subscriptions',
  'Other',
];

async function seedCategories() {
  const existing = await prisma.expenseCategory.findMany({
    select: { name: true },
  });
  const existingNames = new Set(existing.map((c) => c.name.toLowerCase()));

  const toCreate = DEFAULT_CATEGORIES.filter(
    (name) => !existingNames.has(name.toLowerCase()),
  );

  if (toCreate.length)
    await prisma.expenseCategory.createMany({
      data: toCreate.map((name) => ({ name })),
    });

  console.log(`Categories: added ${toCreate.length}, already had ${existing.length}.`);
}

const DEFAULT_CARDS = ['HDFC Pixel Play', 'SBI Cashback'];

async function seedCards() {
  for (const name of DEFAULT_CARDS)
    await prisma.paymentCard.upsert({ where: { name }, update: {}, create: { name } });

  console.log(`Cards: ${DEFAULT_CARDS.join(', ')}.`);
}

const DEFAULT_FRIENDS = ['Aryan', 'Divya', 'Garima', 'Vanshika'];

async function seedFriends(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;

  const existing = await prisma.friend.findMany({ where: { userId: user.id }, select: { name: true } });
  const have = new Set(existing.map((f) => f.name.toLowerCase()));
  const toCreate = DEFAULT_FRIENDS.filter((n) => !have.has(n.toLowerCase()));

  if (toCreate.length)
    await prisma.friend.createMany({ data: toCreate.map((name) => ({ name, userId: user.id })) });

  console.log(`Friends: added ${toCreate.length}, already had ${existing.length}.`);
}

async function seedUser() {
  const name = process.env.SEED_USER_NAME?.trim();
  const email = process.env.SEED_USER_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_USER_PASSWORD;

  if (!name || !email || !password) {
    console.log('User: skipped (set SEED_USER_NAME, SEED_USER_EMAIL and SEED_USER_PASSWORD to create it).');
    return;
  }

  if (password.length < 8 || password.length > 72)
    throw new Error('SEED_USER_PASSWORD must be 8 to 72 characters long');

  const hashedPassword = await bcrypt.hash(password, 12);
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    const same = await bcrypt.compare(password, existing.password);
    await prisma.user.update({
      where: { email },
      data: {
        name,
        ...(same
          ? {}
          : { password: hashedPassword, passwordChangedAt: new Date() }),
      },
    });
    console.log(`User: ${email} already exists${same ? '' : ', password updated'}.`);
  } else {
    await prisma.user.create({ data: { name, email, password: hashedPassword } });
    console.log(`User: created ${email}.`);
  }

  await seedFriends(email);
}

async function main() {
  await seedCategories();
  await seedCards();
  await seedUser();
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
