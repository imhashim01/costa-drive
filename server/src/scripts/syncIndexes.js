// Creates the database indexes (unique booking references, admin emails, search indexes…).
// Run once after creating a new database, and after updates that add indexes:
//   npm run db:indexes
// (`npm run create-admin` also runs it.) The API does not build indexes itself in production,
// so serverless cold starts stay fast.
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { ensureIndexes } from '../utils/indexes.js';

connectDB(env.MONGODB_URI)
  .then(ensureIndexes)
  .then((names) => console.log(`Índices listos: ${names.join(', ')}`)) // eslint-disable-line no-console
  .catch((err) => {
    console.error('Error creando índices:', err.message); // eslint-disable-line no-console
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
