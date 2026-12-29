import { z } from 'zod';
import { text } from '../lib/http.js';
import { itemRoutes } from './items.js';

export const objectiveRoutes = (db) =>
  itemRoutes(db, {
    table: 'objectives',
    feedbackColumn: 'objective_id',
    columns: ['text'],
    schema: z.object({ text: text(1000) }),
    order: 'id',
  });
