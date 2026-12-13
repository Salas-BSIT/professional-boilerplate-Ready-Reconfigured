import { AppDataSource } from '../config/data-source';
import { Task } from '../entities/Task';
import { NotFoundError } from '../utils/errors';

const repo = () => AppDataSource.getRepository(Task);

export class TaskService {
  static async list(userId: number, status?: string, search?: string, isAdmin = false): Promise<Task[]> {
    const qb = repo().createQueryBuilder('task');
    if (!isAdmin) qb.where('task.userId = :userId', { userId });
    if (status && status !== 'All') qb.andWhere('task.status = :status', { status });
    if (search) qb.andWhere('(task.title LIKE :search OR task.description LIKE :search)', { search: `%${search}%` });
    return qb.orderBy('task.createdAt', 'DESC').getMany();
  }

  static async create(userId: number, data: Partial<Task>): Promise<Task> {
    const task = repo().create({
      userId, title: data.title!, description: data.description || null,
      priority: data.priority || 'Medium', status: data.status || 'Pending',
      dueDate: data.dueDate || null
    });
    return repo().save(task);
  }

  static async update(userId: number, id: number, data: Partial<Task>, isAdmin = false): Promise<Task> {
    const task = await repo().findOne({ where: isAdmin ? { id } : { id, userId } });
    if (!task) throw new NotFoundError('Task', id);
    Object.assign(task, data);
    return repo().save(task);
  }

  static async delete(userId: number, id: number, isAdmin = false): Promise<void> {
    const task = await repo().findOne({ where: isAdmin ? { id } : { id, userId } });
    if (!task) throw new NotFoundError('Task', id);
    await repo().remove(task);
  }
}
