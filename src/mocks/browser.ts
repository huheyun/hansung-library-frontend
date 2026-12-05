import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

/** 브라우저(dev · production 빌드)용 MSW 워커 */
export const worker = setupWorker(...handlers);
