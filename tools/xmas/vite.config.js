import { defineConfig } from 'vite';

export default defineConfig({
  // 상대 경로로 빌드해서 /class-quiz/xmas/ 에 올려도 열려요
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: { main: 'index.html', teacher: 'teacher.html', board: 'board.html' },
      output: { manualChunks: { three: ['three'] } },
    },
  },
  test: { environment: 'node', include: ['test/**/*.test.js'] },
});
