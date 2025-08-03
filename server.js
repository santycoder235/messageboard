'use strict';
require('dotenv').config();
const mongoose = require('mongoose');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const app = express();

// Conexión a mongoDB
mongoose.connect(process.env.DB || process.env.MONGO_URI)
.then(() => console.log('MongoDB conectado'))
.catch(err => console.error('Error conectando a MongoDB:', err));

// Seguridad con helmet
app.use(helmet.frameguard({ action: 'sameorigin' }));
app.use(helmet.dnsPrefetchControl({ allow: false }));
app.use(helmet.referrerPolicy({ policy: 'same-origin' }));

// Middleware
app.use('/public', express.static(process.cwd() + '/public'));
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas front-end
app.route('/b/:board/')
  .get((req, res) => {
    res.sendFile(process.cwd() + '/views/board.html');
  });

app.route('/b/:board/:threadid')
  .get((req, res) => {
    res.sendFile(process.cwd() + '/views/thread.html');
  });

app.route('/')
  .get((req, res) => {
    res.sendFile(process.cwd() + '/views/index.html');
  });

// Rutas para FCC testing
const fccTestingRoutes = require('./routes/fcctesting');
fccTestingRoutes(app);

// Rutas API
const apiRoutes = require('./routes/api');
app.use('/api', apiRoutes);

// Middleware 404 Not Found
app.use((req, res, next) => {
  res.status(404).type('text').send('Not Found');
});

// Iniciar servidor y tests si es necesario
const PORT = process.env.PORT || 3000;
const listener = app.listen(PORT, () => {
  console.log(`Listening on port ${PORT}`);
  if (process.env.NODE_ENV === 'test') {
    console.log('Running Tests...');
    setTimeout(() => {
      try {
        require('./test-runner').run();
      } catch (e) {
        console.log('Tests are not valid:');
        console.log(e);
      }
    }, 1500);
  }
});

module.exports = app; // para testing