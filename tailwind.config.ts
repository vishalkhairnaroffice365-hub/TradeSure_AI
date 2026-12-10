import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#111C2E',
          800: '#17243A',
          700: '#223352',
        },
        canvas: '#F4F6F8',
        surface: '#FFFFFF',
        subtle: '#F8FAFC',
        border: '#E2E8F0',
        teal: {
          700: '#0F766E',
          800: '#115E59',
          50: '#F0FDFA',
          100: '#CCFBF1',
        },
        mutedText: '#64748B',
        success: {
          DEFAULT: '#15803D',
          50: '#F0FDF4',
          700: '#15803D',
        },
        warning: {
          DEFAULT: '#D97706',
          50: '#FEF3C7',
          800: '#92400E',
        },
        critical: {
          DEFAULT: '#DC5252',
          50: '#FEE2E2',
          800: '#991B1B',
        },
        info: {
          DEFAULT: '#2563EB',
          50: '#EFF6FF',
          800: '#1E40AF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
