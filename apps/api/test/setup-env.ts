/**
 * Runs before the test framework in every e2e worker.
 * The API's ConfigModule does not override existing variables, so pointing
 * DATABASE_URL at a dedicated file keeps the development database untouched.
 */
process.env.DATABASE_URL = 'file:./test.db';
