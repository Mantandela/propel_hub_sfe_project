const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

// Auth is handled entirely by Supabase Auth on the frontend. This server
// is for business logic that needs a trusted environment — e.g. reports,
// admin actions, or anything using a service-role key. Add routes here
// as those features get built, for example:
// const reportRoutes = require('./routes/reportRoutes');
// app.use('/api/reports', reportRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'Success',
    message: 'Propel Hub backend engine is running perfectly!',
  });
});

module.exports = app;