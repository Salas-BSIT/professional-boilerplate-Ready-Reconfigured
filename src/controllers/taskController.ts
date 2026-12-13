import { Request, Response } from 'express';
import { TaskService } from '../services/taskService';
import { AiSummaryService } from '../services/aiSummaryService';
import { sendSuccess, sendCreated, sendNoContent } from '../utils/response';

export class TaskController {
  static async summarize(req: Request, res: Response) {
    const status = typeof req.body?.status === 'string' ? req.body.status : undefined;
    const search = typeof req.body?.search === 'string' ? req.body.search.trim().slice(0, 150) : undefined;
    const result = await AiSummaryService.summarizeUserTasks(req.user!.userId, status, search);
    sendSuccess(res, result, 'AI task summary generated successfully');
  }
  static async list(req: Request, res: Response) {
    const tasks = await TaskService.list(
      req.user!.userId,
      typeof req.query.status === 'string' ? req.query.status : undefined,
      typeof req.query.search === 'string' ? req.query.search.trim() : undefined,
      req.user!.role === 'admin'
    );
    sendSuccess(res, tasks);
  }
  static async create(req: Request, res: Response) {
    sendCreated(res, await TaskService.create(req.user!.userId, req.body), 'Task created successfully');
  }
  static async update(req: Request, res: Response) {
    sendSuccess(res, await TaskService.update(req.user!.userId, Number(req.params.id), req.body, req.user!.role === 'admin'), 'Task updated successfully');
  }
  static async delete(req: Request, res: Response) {
    await TaskService.delete(req.user!.userId, Number(req.params.id), req.user!.role === 'admin');
    sendNoContent(res);
  }
}
