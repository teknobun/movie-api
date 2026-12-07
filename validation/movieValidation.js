import Joi from "joi";

const maxReleaseYear = new Date().getFullYear() + 5;

export const movieIdSchema = Joi.object({
  id: Joi.number().integer().positive().required()
});

const titleSchema = Joi.string().trim().min(1).max(255);
const directorSchema = Joi.string().trim().min(1).max(255);
const yearSchema = Joi.number().integer().min(1888).max(maxReleaseYear);

export const movieCreateSchema = Joi.object({
  title: titleSchema.required(),
  director: directorSchema.required(),
  year: yearSchema.required()
}).unknown(false);

export const movieUpdateSchema = Joi.object({
  title: titleSchema,
  director: directorSchema,
  year: yearSchema
})
  .min(1)
  .unknown(false);