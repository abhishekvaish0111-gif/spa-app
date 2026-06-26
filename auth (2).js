import 'dotenv/config';
import { seed } from './seedData.js';

seed({ wipe: true });
console.log('Seeded: 1 tenant, 2 users (owner + superadmin), 5 customers, 5 leads.');
console.log('Login -> owner@tarang.test / password123   |   admin@tarang.test / admin123');
