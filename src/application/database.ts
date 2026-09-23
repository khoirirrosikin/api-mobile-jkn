import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { logger } from "./logging";

const adapter = new PrismaMariaDb({
    host: process.env.DATABASE_HOST!,
    user: process.env.DATABASE_USER!,
    password: process.env.DATABASE_PASSWORD!,
    database: process.env.DATABASE_NAME!,
    port: Number(process.env.DATABASE_PORT!),
    connectionLimit: 5,
    timezone: "Asia/Jakarta",
    dateStrings: true,
});

export const prismaClient = new PrismaClient({
    adapter,
    log: [
        {
            emit: "event",
            level: "query",
        },
        {
            emit: "event",
            level: "info",
        },
        {
            emit: "event",
            level: "warn",
        },
        {
            emit: "event",
            level: "error",
        },
    ],
});

prismaClient.$on("query", (event) => {
    logger.info(event);
});

prismaClient.$on("info", (event) => {
    logger.info(event);
});

prismaClient.$on("warn", (event) => {
    logger.warn(event);
});

prismaClient.$on("error", (event) => {
    logger.error(event);
});
