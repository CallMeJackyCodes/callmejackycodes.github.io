import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['tests/unit/**/*.test.js', 'tests/policy/**/*.test.js'], testTimeout: 20000, setupFiles: ['tests/helpers/setup.js'] } });
