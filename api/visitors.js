import {
  BlobNotFoundError,
  BlobPreconditionFailedError,
  get,
  put,
} from '@vercel/blob';
import { createVisitorsHandlers } from './_visitors-core.js';

const handlers = createVisitorsHandlers({
  blobGet: get,
  blobPut: put,
  salt: process.env.VISITORS_HASH_SALT || 'personal-web-page-visitors-v1',
  isPreconditionFailed: (err) =>
    err instanceof BlobPreconditionFailedError || err?.name === 'BlobPreconditionFailedError',
  isNotFound: (err) =>
    err instanceof BlobNotFoundError || err?.name === 'BlobNotFoundError',
});

export const OPTIONS = handlers.OPTIONS;
export const GET = handlers.GET;
export const POST = handlers.POST;
