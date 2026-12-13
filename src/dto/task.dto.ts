import Joi from 'joi';

export const createTaskSchema = Joi.object({
  title: Joi.string().trim().min(1).max(150).required(),
  description: Joi.string().allow('').max(5000).optional(),
  priority: Joi.string().valid('Low', 'Medium', 'High').default('Medium'),
  status: Joi.string().valid('Pending', 'In Progress', 'Completed').default('Pending'),
  dueDate: Joi.date().iso().allow(null, '').optional()
});

export const updateTaskSchema = Joi.object({
  title: Joi.string().trim().min(1).max(150),
  description: Joi.string().allow('').max(5000),
  priority: Joi.string().valid('Low', 'Medium', 'High'),
  status: Joi.string().valid('Pending', 'In Progress', 'Completed'),
  dueDate: Joi.date().iso().allow(null, '')
}).min(1);

export const taskIdSchema = Joi.object({ id: Joi.number().integer().positive().required() });
