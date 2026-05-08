/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Primary purple
        primary: {
          50:  '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5b21b6',
          900: '#4c1d95',
        },
        // Gold/XP
        xp: {
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
        // Dark background layers
        dark: {
          900: '#050508',
          800: '#0a0a12',
          700: '#0f0f1a',
          600: '#141422',
          500: '#1a1a2e',
          400: '#1e1e35',
        },
        // Success/income green
        income: '#10b981',
        // Danger/expense red
        expense: '#ef4444',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Inter', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-dark': 'linear-gradient(135deg, #0a0a12 0%, #0f0f1a 50%, #140a1e 100%)',
        'gradient-card': 'linear-gradient(135deg, rgba(139,92,246,0.08) 0%, rgba(10,10,18,0.6) 100%)',
        'gradient-primary': 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
        'gradient-xp': 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)',
        'gradient-income': 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
        'gradient-expense': 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)',
      },
      boxShadow: {
        'glow-purple': '0 0 20px rgba(139,92,246,0.3), 0 0 40px rgba(139,92,246,0.1)',
        'glow-xp':     '0 0 20px rgba(245,158,11,0.3), 0 0 40px rgba(245,158,11,0.1)',
        'glow-income': '0 0 15px rgba(16,185,129,0.25)',
        'glow-expense':'0 0 15px rgba(239,68,68,0.25)',
        'glass':       '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)',
        'glass-hover': '0 12px 40px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)',
      },
      animation: {
        'fade-in':   'fadeIn 0.4s ease-out',
        'slide-up':  'slideUp 0.4s ease-out',
        'pulse-xp':  'pulseXp 2s ease-in-out infinite',
        'float':     'float 3s ease-in-out infinite',
        'glow-pulse':'glowPulse 2s ease-in-out infinite',
        'spin-slow': 'spin 3s linear infinite',
      },
      keyframes: {
        fadeIn:   { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp:  { from: { opacity: '0', transform: 'translateY(20px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pulseXp:  { '0%,100%': { boxShadow: '0 0 10px rgba(245,158,11,0.3)' }, '50%': { boxShadow: '0 0 25px rgba(245,158,11,0.6)' } },
        float:    { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
        glowPulse:{ '0%,100%': { opacity: '0.6' }, '50%': { opacity: '1' } },
      },
      backdropBlur: { xs: '2px' },
    },
  },
  plugins: [require('@tailwindcss/forms')],
}
