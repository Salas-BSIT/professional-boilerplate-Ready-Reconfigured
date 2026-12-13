import Joi from 'joi';
export const updateProfileSchema = Joi.object({
  name: Joi.string().min(2).max(100),
  age: Joi.number().integer().min(13).max(120).allow(null),
  gender: Joi.string().valid('Male', 'Female', 'Other', 'Prefer not to say').allow(null),
}).min(1);


export const changeOwnPasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({ 'any.required': 'Current password is required' }),
  newPassword: Joi.string().min(8).max(50).pattern(/^(?=.*[A-Za-z])(?=.*\d)/).required().messages({
    'string.min': 'New password must be at least 8 characters',
    'string.pattern.base': 'New password must contain at least one letter and one number',
    'any.required': 'New password is required',
  }),
}).required();
