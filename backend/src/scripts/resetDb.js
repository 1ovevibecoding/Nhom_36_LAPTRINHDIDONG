require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const THU_MUC_DB = path.join(__dirname, '..', '..', 'db');
const CAC_FILE = ['schema.sql', 'seed.sql'];

async function chay() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Thieu DATABASE_URL trong .env');
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  try {
    for (const tenFile of CAC_FILE) {
      const duongDan = path.join(THU_MUC_DB, tenFile);
      const sql = fs.readFileSync(duongDan, 'utf8');
      console.log(`[N36] Dang chay ${tenFile}...`);
      await client.query(sql);
    }
    console.log('[N36] Reset CSDL xong.');
  } finally {
    await client.end();
  }
}

chay().catch((err) => {
  console.error('[N36] Reset CSDL that bai:', err.message);
  process.exit(1);
});
