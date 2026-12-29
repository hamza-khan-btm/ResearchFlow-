import { z } from 'zod';
import { date, optionalText, text } from '../lib/http.js';
import { itemRoutes } from './items.js';

export const milestoneRoutes = (db) =>
  itemRoutes(db, {
    table: 'milestones',
    feedbackColumn: 'milestone_id',
    columns: ['title', 'description', 'due_date'],
    schema: z.object({ title: text(200), description: optionalText(2000), due_date: date }),
    order: 'due_date, id',
  });
