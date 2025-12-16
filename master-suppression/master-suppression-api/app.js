// require('dotenv').config();
// const express = require('express');
// const path = require('path');
// const cookieParser = require('cookie-parser');
// const logger = require('morgan');
// const cors = require('cors');
// const timeout = require('connect-timeout');

// const sequelize = require('./config/database');
// const loginRoutes = require('./routes/login');
// const exportFileRoutes = require('./routes/exportfile');
// const indexRoutes = require('./routes/index');
// const cronRoutes = require('./routes/cron');

// const app = express();

// // // // // 
// app.use(cors({
//   origin: 'http://master-suppression.lopsolutions.com',
//   credentials: true,
// }));

// app.options('*', cors());


// app.use(logger('dev'));
// app.use(express.json());
// app.use(express.urlencoded({ extended: false }));
// app.use(cookieParser());
// app.use(timeout('10s'));

// // Routes
// app.use('/api', loginRoutes);
// app.use('/api', exportFileRoutes);
// app.use('/api', indexRoutes);
// app.use('/api', cronRoutes);

// // Middleware to check if a request timed out
// app.use((req, res, next) => {
//   if (!req.timedout) next();
// });

// // Error handler for timeout errors
// app.use(function (err, req, res, next) {
//   if (err.timeout) {
//     return res.status(503).json({ error: 'Request timed out. Please try again later.' });
//   }
//   next(err); // Pass other errors to default error handler
// });

// // Sync the database
// sequelize.sync({ force: false }).then(() => {
//   console.log('Database synced');
// }).catch((err) => {
//   console.error('Unable to sync the database:', err);
// });

// module.exports = app;



require('dotenv').config();
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors');
const timeout = require('connect-timeout');

const sequelize = require('./config/database');
const loginRoutes = require('./routes/login');
const exportFileRoutes = require('./routes/exportfile');
const indexRoutes = require('./routes/index');
const cronRoutes = require('./routes/cron');

const app = express();

// ----------------------
// CORS Middleware
// ----------------------
// Only allow your frontend origin and support credentials
const allowedOrigin = 'http://master-suppression.lopsolutions.com';

app.use((req, res, next) => {
  console.log(`Received ${req.method} request for ${req.url}`);
  next();
});

app.use(cors({
  origin: allowedOrigin,
  credentials: true, // Allow cookies/auth headers
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization']
}));

// Handle preflight OPTIONS requests globally
app.options('*', cors({
  origin: allowedOrigin,
  credentials: true,
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization']
}));


// ----------------------
// Other Middlewares
// ----------------------
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(timeout('10s'));

// ----------------------
// Routes
// ----------------------
app.use('/api', loginRoutes);
app.use('/api', exportFileRoutes);
app.use('/api', indexRoutes);
app.use('/api', cronRoutes);

// ----------------------
// Timeout Middleware
// ----------------------
app.use((req, res, next) => {
  if (!req.timedout) next();
});

// ----------------------
// Error handler for timeout
// ----------------------
app.use((err, req, res, next) => {
  if (err.timeout) {
    return res.status(503).json({ error: 'Request timed out. Please try again later.' });
  }
  next(err);
});

// ----------------------
// Sync Database
// ----------------------
sequelize.sync({ force: false })
  .then(() => console.log('Database synced'))
  .catch(err => console.error('Unable to sync the database:', err));

module.exports = app;
