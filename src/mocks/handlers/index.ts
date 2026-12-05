import { authHandlers } from './auth';
import { booksHandlers } from './books';
import { chatHandlers } from './chat';
import { robotHandlers } from './robot';
import { scanHandlers } from './scan';

export const handlers = [
  ...booksHandlers,
  ...robotHandlers,
  ...authHandlers,
  ...scanHandlers,
  ...chatHandlers,
];
