# Systems Laboratory Architecture

## Separation of Concerns
- **Pure Simulation Engines** (`src/systems/*.js`): Zero React/DOM dependencies; deterministic state transitions, bounded inputs, and step-trace generation.
- **Shared Laboratory Shell** (`src/components/systems/SystemsLabShell.jsx`): Unified header, preset selector, telemetry strip, integrated P04 challenge drawer, and complexity notes.
- **Lazy-Loaded Lab Pages** (`src/pages/labs/*.jsx`): Imported via `React.lazy()` in `src/App.jsx` behind `ProtectedRoute`, reusing `PlaybackControls` for deterministic step navigation.
