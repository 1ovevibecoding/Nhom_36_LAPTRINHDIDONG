const { truyVan } = require('../db');

async function health(req, res) {
  await truyVan('SELECT 1');
  res.json({ status: 'ok', db: true });
}

module.exports = { health };
