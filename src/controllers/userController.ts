import { Request, Response } from 'express';
import { UserService } from '../services/userService';
import { sendSuccess, sendCreated, sendNoContent, sendPaginated, createPaginationMeta } from '../utils/response';
import { createLogger } from '../utils/logger';
import { ForbiddenError } from '../utils/errors';

const logger = createLogger('UserController');

export class UserController {
    static async updateMe(req: Request, res: Response) {
        const user = await UserService.updateProfile(req.user!.userId, req.body);
        sendSuccess(res, user, 'Profile updated successfully');
    }

    static async changeMyPassword(req: Request, res: Response) {
        await UserService.changeOwnPassword(req.user!.userId, req.body.currentPassword, req.body.newPassword);
        sendSuccess(res, null, 'Password changed successfully');
    }

    static async getAll(req: Request, res: Response) {
        const { page = 1, limit = 10, sort = 'createdAt', order = 'DESC' } = res.locals.validatedQuery ?? req.query;
        
        const [users, total] = await UserService.findAll({
            page: Number(page),
            limit: Number(limit),
            sort: sort as string,
            order: order as 'ASC' | 'DESC',
        });
        
        const meta = createPaginationMeta(total, Number(page), Number(limit));
        
        logger.info('Users retrieved', { count: total, page, limit });
        sendPaginated(res, users, meta);
    }

    static async getById(req: Request, res: Response) {
        const id = Number(req.params.id);
        const user = await UserService.findById(id);
        
        logger.info('User retrieved', { userId: id });
        sendSuccess(res, user);
    }

    static async create(req: Request, res: Response) {
        const user = await UserService.create(req.body);
        
        logger.info('User created', { userId: user.id, email: user.email });
        sendCreated(res, user, 'User created successfully');
    }

    static async update(req: Request, res: Response) {
        const id = Number(req.params.id);
        // Prevent an administrator from accidentally removing their own admin access.
        if (id === req.user!.userId && req.body.role === 'user') {
            throw new ForbiddenError('You cannot remove your own administrator role.');
        }
        const user = await UserService.update(id, req.body);
        
        logger.info('User updated', { userId: id });
        sendSuccess(res, user, 'User updated successfully');
    }

    static async delete(req: Request, res: Response) {
        const id = Number(req.params.id);
        await UserService.delete(id);
        
        logger.info('User deleted', { userId: id });
        sendNoContent(res);
    }
}
