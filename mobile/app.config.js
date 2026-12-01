const appJson = require('./app.json');

module.exports = () => {
  const isGhPages = process.env.GITHUB_PAGES === 'true';
  return {
    ...appJson.expo,
    experiments: {
      ...(appJson.expo.experiments || {}),
      ...(isGhPages ? { baseUrl: '/StevsMedia/mobile' } : {}),
    },
  };
};
