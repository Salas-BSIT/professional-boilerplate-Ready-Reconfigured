import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';
import { UnauthorizedError } from '../utils/errors';
import { createLogger } from '../utils/logger';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { ForbiddenError } from '../utils/errors';

const logger = createLogger('AuthMiddleware');

// Extend Express Request type to include user
declare global {
    namespace Express {
        interface Request {
            user?: {
                userId: number;
                email: string;
                role: 'user' | 'admin';
            };
        }
    }
}

/**
 * Authentication middleware
 * Extracts and validates JWT token from Authorization header
 */
export const authMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
try {
    // 1. Extract token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        throw new UnauthorizedError('No token provided');
    }

    // 2. Check format: "Bearer <token>"
    if (!authHeader.startsWith('Bearer ')) {
        throw new UnauthorizedError('Invalid token format. Use: Bearer <token>');
    }

    // 3. Extract token
    const token = authHeader.split(' ')[1];

    if (!token) {
        throw new UnauthorizedError('No token provided');
    }

    // 4. Verify token
    const decoded = await AuthService.verifyToken(token);

    // 5. Load the current role from the database so administrator permissions
    // take effect immediately and cannot be forged through a client-side token.
    const account = await AppDataSource.getRepository(User).findOne({
        where: { id: decoded.userId },
        select: { id: true, role: true, isActive: true },
    });
    if (!account || !account.isActive) throw new UnauthorizedError('User account is unavailable');
    req.user = { ...decoded, role: account.role };

    logger.debug('Token validated', { userId: decoded.userId });

    // 6. Continue to next middleware/route
    next();

} catch (error) {
    if (error instanceof UnauthorizedError) {
        logger.warn('Authentication failed', {
            path: req.path,
            error: error.message,
        });

        next(error);
    } else {
        logger.error('Auth middleware error', { error });

        next(new UnauthorizedError('Authentication failed'));
    }
}
};    

/** Restrict user-management endpoints to accounts with an admin role. */
export const adminMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new UnauthorizedError('Authentication required');
        const user = await AppDataSource.getRepository(User).findOne({
            where: { id: req.user.userId },
            select: { id: true, role: true, isActive: true },
        });
        if (!user || !user.isActive) throw new UnauthorizedError('User account is unavailable');
        if (user.role !== 'admin') throw new ForbiddenError('Administrator access required');
        next();
    } catch (error) {
        next(error);
    }
};
