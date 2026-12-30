"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pool = void 0;
require("dotenv/config");
const pg_1 = require("pg");
const connectionString = process.env.DATABASE_URL ?? '';
const isProduction = process.env.NODE_ENV === 'production' ||
    (connectionString !== '' &&
        !connectionString.includes('localhost') &&
        !connectionString.includes('127.0.0.1'));
exports.pool = new pg_1.Pool({
    connectionString,
    ssl: isProduction ? { rejectUnauthorized: false } : false,
});
//# sourceMappingURL=db.js.map