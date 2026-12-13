import { Router } from 'express';
import { UserController } from '../controllers/userController';
import { authMiddleware, adminMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { 
    createUserSchema, 
    updateUserSchema, 
    idParamSchema,
    paginationQuerySchema 
} from '../dto/user.dto';
import { asyncHandler } from '../utils/asyncHandler';
import { updateProfileSchema, changeOwnPasswordSchema } from '../dto/profile.dto';

export const userRoutes = Router();

userRoutes.put('/me', authMiddleware, validate(updateProfileSchema), asyncHandler(UserController.updateMe));
userRoutes.put('/me/password', authMiddleware, validate(changeOwnPasswordSchema), asyncHandler(UserController.changeMyPassword));

userRoutes.get(
    '/',
    authMiddleware,
    adminMiddleware,
    validate(paginationQuerySchema, 'query'),
    asyncHandler(UserController.getAll)
);

userRoutes.get(
    '/:id',
    authMiddleware,
    adminMiddleware,
    validate(idParamSchema, 'params'),
    asyncHandler(UserController.getById)
);

userRoutes.post(
    '/',
    authMiddleware,
    adminMiddleware,
    validate(createUserSchema),
    asyncHandler(UserController.create)
);

userRoutes.put(
    '/:id',
    authMiddleware,
    adminMiddleware,
    validate(idParamSchema, 'params'),
    validate(updateUserSchema),
    asyncHandler(UserController.update)
);

userRoutes.delete(
    '/:id',
    authMiddleware,
    adminMiddleware,
    validate(idParamSchema, 'params'),
    asyncHandler(UserController.delete)
);
