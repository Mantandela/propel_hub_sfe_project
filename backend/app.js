const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());








app.get('/api/health', (req, res) => {
  res.json({
    status: 'Success',
    message: 'Propel Hub backend engine is running perfectly!',
  });
});

module.exports = app;