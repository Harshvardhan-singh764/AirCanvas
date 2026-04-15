# AirCanvas

A React + TypeScript + Vite prototype for AirCanvas with MediaPipe hand tracking, Zustand state, and Framer Motion UI.

## Files created
- `src/hooks/useHandTracking.ts`
- `src/hooks/useGestureClassifier.ts`
- `src/components/Canvas.tsx`
- `src/components/FilePanel.tsx`
- `src/store/canvasStore.ts`
- `src/App.tsx`
- `src/main.tsx`
- `src/styles.css`
- `package.json`
- `tsconfig.json`
- `vite.config.ts`

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run development server:
   ```bash
   npm run dev
   ```

## Notes

- The app uses the MediaPipe Hands package and a mirrored webcam feed for AR-style drawing.
- File saving uses the File System Access API, so run in a secure context or supported browser.
