import { Router } from 'express';
import { TaskController } from '../controllers/taskController';
import { authMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createTaskSchema, updateTaskSchema, taskIdSchema } from '../dto/task.dto';
import { asyncHandler } from '../utils/asyncHandler';

export const taskRoutes = Router();
taskRoutes.use(authMiddleware);
taskRoutes.get('/', asyncHandler(TaskController.list));
taskRoutes.post('/summary', asyncHandler(TaskController.summarize));
taskRoutes.post('/', validate(createTaskSchema), asyncHandler(TaskController.create));
taskRoutes.put('/:id', validate(taskIdSchema, 'params'), validate(updateTaskSchema), asyncHandler(TaskController.update));
taskRoutes.delete('/:id', validate(taskIdSchema, 'params'), asyncHandler(TaskController.delete));
