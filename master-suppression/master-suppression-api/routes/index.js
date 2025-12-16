var express = require('express');
const fs = require('fs');
const path = require('path');

require('dotenv').config();

var router = express.Router();

const ENV_FILE_PATH = path.join(`${process.env.LIVE_MASTER_DIR_URL}`, '.env');

console.log(ENV_FILE_PATH);

router.get('/env', (req, res) => {
  try {
    const envContent = fs.readFileSync(ENV_FILE_PATH, 'utf8');
    res.status(200).json({ envContent });
  } catch (error) {
    console.error('Error reading .env file:', error);
    res.status(500).json({ error: 'Failed to read .env file' });
  }
});

module.exports = router;
