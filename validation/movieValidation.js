import Joi from "joi";

const maxReleaseYear = new Date().getFullYear() + 5;

export const movieIdSchema = Joi.object({
  id: Joi.number().integer().positive().required()
});

const titleField = Joi.string().trim().min(1);
const directorField = Joi.string().trim().min(1);
const yearField = Joi.number().integer().min(1888).max(maxReleaseYear);

export const createOrReplaceMovieSchema = Joi.object({
  title: titleField.required(),
  director: directorField.required(),
  year: yearField.required()
});

export const patchMovieSchema = Joi.object({
  title: titleField,
  director: directorField,
  year: yearField
}).min(1);