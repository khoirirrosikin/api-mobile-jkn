import winston from "winston";
import DailyRotateFile from "winston-daily-rotate-file";

const logFormat = winston.format.combine(
    winston.format.timestamp({
        format: "YYYY-MM-DD HH:mm:ss",
    }),
    winston.format.errors({ stack: true }),
    winston.format.json({ space: 2 }),
);

export const logger = winston.createLogger({
    level: "debug",
    format: logFormat,
    transports: [
        new winston.transports.Console(),
        new DailyRotateFile({
            filename: "logs/%DATE%.log",
            datePattern: "YYYY-MM-DD",
            zippedArchive: true,
            maxSize: "20m",
        }),
    ],
});

export const activityLogger = winston.createLogger({
    level: "info",
    format: logFormat,
    defaultMeta: { service: "activity-log" },
    transports: [
        new winston.transports.Console(),
    ],
});

export const backgroundTaskLogger = winston.createLogger({
    level: "info",
    format: logFormat,
    defaultMeta: { service: "background-task" },
    transports: [
        new winston.transports.Console(),
    ],
});
