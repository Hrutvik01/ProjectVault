import { Router } from 'express';
import mongoose from 'mongoose';
import {
  connectToDatabase,
  DatabaseConfigurationError
} from '../database/connection.js';

const router = Router();

router.get('/health/database', async (_req, res) => {
  try {
    await connectToDatabase();
    await mongoose.connection.db.admin().ping();

    return res.status(200).json({
      success: true,
      data: {
        status: 'connected',
        database: mongoose.connection.name
      },
      message: 'MongoDB connection is healthy.'
    });
  } catch (error) {
    const missingConfiguration = error instanceof DatabaseConfigurationError
      && error.code === 'MONGODB_URI_MISSING';
    const invalidConfiguration = error instanceof DatabaseConfigurationError
      && error.code === 'MONGODB_URI_INVALID';

    if (process.env.NODE_ENV !== 'test') {
      // Log the error class only. Never print a URI or authentication details.
      console.error(`[Project Vault] Database health check failed (${error?.name ?? 'Error'}).`);
    }

    return res.status(503).json({
      success: false,
      data: {
        status: missingConfiguration ? 'not_configured' : 'unavailable'
      },
      error: {
        code: missingConfiguration
          ? 'DATABASE_NOT_CONFIGURED'
          : invalidConfiguration
            ? 'DATABASE_CONFIGURATION_INVALID'
            : 'DATABASE_UNAVAILABLE',
        message: missingConfiguration
          ? 'MONGODB_URI has not been configured on the server.'
          : invalidConfiguration
            ? 'MONGODB_URI must use a supported MongoDB connection scheme.'
            : 'MongoDB is unavailable. Check the Atlas network access list and database user.'
      }
    });
  }
});

export default router;
