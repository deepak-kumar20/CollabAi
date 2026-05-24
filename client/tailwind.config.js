import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // INK — the warm near-black base.
        // Avoids the cold "pure black" that screams generic dark-mode SaaS.
        ink: {
          50:  '#f7f5f1',
          100: '#ece8df',
          200: '#d8d1c1',
          300: '#a39c8c',
          400: '#6e6859',
          500: '#43403a',
          600: '#2c2a25',
          700: '#1f1d1a',
          800: '#161412',
          900: '#100e0c',
          950: '#0a0907',
        },
        // CREAM — paper. Used for content surfaces and bright moments.
        cream: {
          50:  '#fbf8f1',
          100: '#f5efe2',
          200: '#ebe2cc',
          300: '#d8c9a7',
          400: '#b9a47b',
          500: '#9a8359',
          600: '#7a6843',
          700: '#5a4d33',
          800: '#3a3221',
          900: '#1f1b12',
        },
        // MARIGOLD — the single bold accent. Used like a highlighter.
        marigold: {
          50:  '#fdf6e3',
          100: '#fae8b5',
          200: '#f5d472',
          300: '#f0bd3d',
          400: '#e6a416',
          500: '#c98a0d',
          600: '#a06b0b',
          700: '#7a510a',
          800: '#553808',
        },
        // VERMILLION — for "live" / recording / active states. Like a "now on air" lamp.
        vermillion: {
          400: '#f25c4d',
          500: '#dc3a2b',
          600: '#b1281c',
        },
        // MOSS — used sparingly for "online" presence.
        moss: {
          400: '#9bb069',
          500: '#7d9148',
        },
      },
      fontFamily: {
        // Editorial serif — display, headlines, accents.
        display: ['"Fraunces"', 'Georgia', 'serif'],
        // Clean sans — UI, body
        sans: ['Inter', '"InterVariable"', 'system-ui', 'sans-serif'],
        // Mono for meta — timestamps, IDs, kbd, code
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      fontSize: {
        // Editorial display sizes
        'display-lg': ['clamp(3.5rem, 9vw, 7rem)', { lineHeight: '0.95', letterSpacing: '-0.04em' }],
        'display':    ['clamp(2.5rem, 6vw, 4.5rem)', { lineHeight: '1.0',  letterSpacing: '-0.03em' }],
        'display-sm': ['clamp(1.875rem, 4vw, 2.75rem)', { lineHeight: '1.05', letterSpacing: '-0.02em' }],
        'micro':      ['0.6875rem', { lineHeight: '1', letterSpacing: '0.12em' }],
      },
      letterSpacing: {
        tightest: '-0.04em',
        marquee: '0.12em',
      },
      opacity: {
        2:  '0.02',
        4:  '0.04',
        6:  '0.06',
        8:  '0.08',
        12: '0.12',
        18: '0.18',
        22: '0.22',
        45: '0.45',
        55: '0.55',
        65: '0.65',
        85: '0.85',
      },
      boxShadow: {
        // Subtle, ink-tinted shadows — never the indiscriminate "shadow-md"
        ink: '0 24px 60px -20px rgba(0, 0, 0, 0.55)',
        chip: 'inset 0 0 0 1px rgba(245, 239, 226, 0.08)',
        marigold: '0 0 0 4px rgba(230, 164, 22, 0.18)',
      },
      backgroundImage: {
        // Subtle paper grain — applied via mix-blend-multiply on cream surfaces
        grain: "url(\"data:image/svg+xml;utf8,<svg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.5 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")",
        // Hairline horizontal lines, evocative of ruled paper
        rule: 'repeating-linear-gradient(180deg, transparent 0, transparent 31px, rgba(67,64,58,0.12) 31px, rgba(67,64,58,0.12) 32px)',
      },
      keyframes: {
        'cursor-blink': {
          '0%, 49%': { opacity: '1' },
          '50%, 100%': { opacity: '0' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'marquee': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'pulse-dot': {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.4)', opacity: '0.5' },
        },
      },
      animation: {
        'cursor-blink': 'cursor-blink 1s steps(1) infinite',
        'fade-up': 'fade-up 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both',
        'marquee': 'marquee 40s linear infinite',
        'pulse-dot': 'pulse-dot 1.8s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [typography],
};
