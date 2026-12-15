# Getting started

Use Node.js 22 and npm (a compatible supported version), Git and a modern browser. Native verification additionally requires language toolchains: C/C++ compiler, CMake, Python 3, JDK 17 and Node.js. Strict WASM verification requires Emscripten.

```sh
git clone https://github.com/ByteCraft0/AlgoLens.git
cd AlgoLens
npm ci
```

Copy `.env.example` to `.env.local` (`Copy-Item .env.example .env.local` in PowerShell, `cp .env.example .env.local` in a POSIX shell). Configure your own authorized Supabase project using its URL and public publishable/anon key. Never use service-role keys or database passwords in Vite variables. Follow [Supabase setup](SUPABASE_SETUP_GUIDE.md) and [current security review](P08_SUPABASE_SECURITY_REVIEW.md); do not apply migrations blindly to an existing database. Keep `VITE_AUTH_SIGNUP_ENABLED=false` and server signup closed unless explicitly approved. Use an authorized existing account for protected routes. Configure a real monitored privacy contact for your deployment.

```sh
npm run dev
npm run lint
npm test
npm run build
npm run check:budgets
```

Open the localhost address printed by Vite. For native checks run `npm run verify:native` and `npm run test:libraries`; for strict WASM run `npm run test:wasm:strict`. These commands may require additional toolchains. See [library architecture](NATIVE_LIBRARY_ARCHITECTURE.md). Production build is not authorization to deploy.
