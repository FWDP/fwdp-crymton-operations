module.exports = {
  apps: [{
    name: 'crymton',
    cwd: __dirname,
    script: './node_modules/next/dist/bin/next',
    args: ['start', '--hostname', '127.0.0.1'],
    exec_mode: 'fork',
    instances: 1,
    autorestart: true,
    restart_delay: 3000,
    kill_timeout: 10000,
    env: { NODE_ENV: 'production', PORT: process.env.PORT || '8086', NEXT_TELEMETRY_DISABLED: '1' },
  }],
}
