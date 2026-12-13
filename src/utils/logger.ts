import winston from 'winston';
import path from 'path';
import { config } from '../config/env';

const logFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.metadata({ fillExcept: ['message', 'level', 'timestamp'] }),
    winston.format.json()
);

const consoleFormat = winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, metadata }) => {
        const meta = metadata && typeof metadata === 'object' && Object.keys(metadata).length
            ? JSON.stringify(metadata)
            : '';
        return `${timestamp} [${level}]: ${message} ${meta}`;
    })
);

export const logger = winston.createLogger({
    level: config.isProd ? 'info' : 'debug',
    format: logFormat,
    defaultMeta: { service: 'api' },
    transports: [
        new winston.transports.File({
            filename: path.join('logs', 'combined.log'),
            maxsize: 5242880,
            maxFiles: 5,
        }),
        new winston.transports.File({
            filename: path.join('logs', 'error.log'),
            level: 'error',
            maxsize: 5242880,
            maxFiles: 5,
        }),
    ],
    exitOnError: false,
});

// Always log to the console: hosts like Render only show stdout/stderr in their dashboard.
// Dev gets the readable colored format, production gets JSON.
logger.add(new winston.transports.Console({
    format: config.isDev ? consoleFormat : logFormat,
}));

export const createLogger = (context: string) => {
    return logger.child({ context });
};