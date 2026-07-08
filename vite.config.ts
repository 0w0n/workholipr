import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id: string) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/assets', filename)
      }
    },
  }
}

export default defineConfig({
  plugins: [
    figmaAssetResolver(),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  assetsInclude: ['**/*.svg', '**/*.csv'],

  // 🌟 고급 빌드 최적화: 파일 잘게 쪼개기 + 경고 한도 늘리기
  build: {
    chunkSizeWarningLimit: 1000, // 기본 500kB 경고 기준을 1000kB(1MB)로 상향 조정
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules')) {
            // 용량이 큰 라이브러리들을 각각 별도의 파일로 쪼개줍니다.
            if (id.includes('lucide-react')) return 'lucide-icons';
            if (id.includes('@supabase')) return 'supabase';
            if (id.includes('react')) return 'react-vendor';
            return 'vendor'; // 나머지는 묶음
          }
        }
      }
    }
  }
})