import { z } from 'zod';

export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function parse(schema, input) {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const fields = {};
  for (const issue of result.error.issues) fields[issue.path.join('.') || 'form'] ??= issue.message;
  throw new HttpError(400, 'Please check the highlighted fields.', fields);
}

export const text = (max) =>
  z.string({ error: 'Required.' }).trim().min(1, 'Required.').max(max, `Use at most ${max} characters.`);
export const optionalText = (max) => z.string().trim().max(max, `Use at most ${max} characters.`).default('');
export const id = z.coerce.number({ error: 'Choose one.' }).int().positive('Choose one.');
export const date = z.iso.date({ error: 'Enter a valid date.' });

export function parseId(value) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) throw new HttpError(404, 'Not found.');
  return number;
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message, fields: error.fields });
  }
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'The request is too large.' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
  console.error(error);
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
}
