// `app.json` tiene la configuración. Aquí solo se añade la carpeta en la que vive la web cuando no está en la raíz
// del dominio, como en GitHub Pages: ARTERIA_BASE=/arteria
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: process.env.ARTERIA_BASE ?? '' },
});
