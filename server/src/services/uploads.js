import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { HttpError } from '../lib/http.js';

export const MAX_FILE_MB = 10;

// Allowed types with the first bytes such a file must have.
const signatures = { '.pdf': Buffer.from('%PDF-'), '.docx': Buffer.from([0x50, 0x4b, 0x03, 0x04]) };

const refuse = (message, status = 400) => new HttpError(status, message, { file: message });

// Saves one file from the field "file" under a random name and checks what it really is.
export function receiveFile(uploadDir) {
  fs.mkdirSync(uploadDir, { recursive: true });
  const upload = multer({
    storage: multer.diskStorage({ destination: uploadDir, filename: (req, file, done) => done(null, randomUUID()) }),
    limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: 1, fields: 5, fieldSize: 10_000 },
    defParamCharset: 'utf8',
    fileFilter: (req, file, done) =>
      signatures[extension(file)] ? done(null, true) : done(refuse('Upload a PDF or DOCX file.')),
  }).single('file');

  return (req, res, next) => {
    upload(req, res, (error) => {
      if (error?.code === 'LIMIT_FILE_SIZE') return next(refuse(`The file is larger than ${MAX_FILE_MB} MB.`, 413));
      if (error instanceof multer.MulterError) return next(refuse('The upload could not be read. Please try again.'));
      if (error) return next(error);
      if (!req.file) return next(refuse('Choose a file.'));
      if (!hasSignature(req.file)) {
        discard(req.file);
        return next(refuse('This file is not a real PDF or DOCX document.'));
      }
      next();
    });
  };
}

export const discard = (file) => fs.rmSync(file.path, { force: true });

const extension = (file) => path.extname(file.originalname).toLowerCase();

function hasSignature(file) {
  const expected = signatures[extension(file)];
  const start = Buffer.alloc(expected.length);
  const handle = fs.openSync(file.path);
  try {
    fs.readSync(handle, start, 0, start.length, 0);
  } finally {
    fs.closeSync(handle);
  }
  return start.equals(expected);
}
