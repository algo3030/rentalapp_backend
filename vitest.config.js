import { defineConfig } from 'vitest/config';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.development.local' });

export default defineConfig({
  test: {
    globals: true,
  }
});