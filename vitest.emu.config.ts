import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['src/testy/*.emu.ts'], fileParallelism: false } });
