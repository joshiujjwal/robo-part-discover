import { PrismaClient } from '@prisma/client';

/** Single shared connection pool; never construct a client in a route. */
export const prisma = new PrismaClient();
