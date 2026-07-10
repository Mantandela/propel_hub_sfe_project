require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

// Auth is handled entirely by Supabase Auth on the frontend (see
// src/utils/authService.js). This server is for business logic that
// needs a trusted environment — e.g. generating reports, admin actions,
// or anything using a service-role key instead of the public anon key.
//
// Add routes here as those features get built, for example:
// const reportRoutes = require('./routes/reportRoutes');
// app.use('/api/reports', reportRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'Success',
    message: 'Propel Hub backend engine is running perfectly!',
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running smoothly on port ${PORT}`);
});