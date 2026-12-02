module.exports = {
  apps: [
    {
      name: 'nexus-bot',
      script: 'dist/index.js',
      cwd: '/opt/nexus-bot',
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
      },
      error_file: '/var/log/nexus-bot/error.log',
      out_file: '/var/log/nexus-bot/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      restart_delay: 5000,
    },
  ],
};
