// PM2 process definitions for the HOODLE deployment (hoodle.name).
// Isolated from other apps on the box: unique names, unique localhost ports,
// bound to 127.0.0.1 (only nginx reaches them).
module.exports = {
  apps: [
    {
      name: 'hoodle-api',
      cwd: '/var/www/hoodle/apps/api',
      script: 'dist/main.js',
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
        HOST: '127.0.0.1',
        PORT: '4141',
        WEB_ORIGIN: 'https://hoodle.name,https://www.hoodle.name',
        // real on-chain mode — Robinhood Chain mainnet
        HOODLE_REGISTRY: '0x785a1148d782b31f3b7594721f7333741bec6149',
        ROBINHOOD_RPC: 'https://rpc.mainnet.chain.robinhood.com',
        // production serves only real data — no simulated population
        HOODLE_SIMULATION: 'off',
      },
    },
    {
      name: 'hoodle-web',
      cwd: '/var/www/hoodle/apps/web',
      script: 'npm',
      args: 'run start',
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '400M',
      env: {
        NODE_ENV: 'production',
        PORT: '3141',
        HOSTNAME: '127.0.0.1',
        API_INTERNAL_URL: 'http://127.0.0.1:4141/api',
        NEXT_PUBLIC_API_URL: 'https://hoodle.name/api',
      },
    },
  ],
};
