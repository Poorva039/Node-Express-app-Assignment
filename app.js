/******************************************************************************
 *** 
 * ITE5315 – Assignment 2 
 * I declare that this assignment is my own work in accordance with Humber Academic Policy. 
 * No part of this assignment has been copied manually or electronically from any other source 
 * (including web sites) or distributed to other students. 
 * 
 * Name: Poorva Patel  Student ID: N01710904 Date: October 26, 2025 
 * 
 * ******************************************************************************
 **/

// Import required modules
const express = require('express');
const path = require('path');
const { body, validationResult } = require('express-validator');
const exphbs = require('express-handlebars');
const fs = require('fs').promises;


// Initialize the Express app
var app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Define port number
const port = process.env.port || 3000;

// Serve static files like CSS and images from "public" directory
app.use(express.static(path.join(__dirname, 'public')));

// Configure Express to use Handlebars (.hbs) as the view engine
app.engine('.hbs', exphbs({ 
  extname: '.hbs',
  defaultLayout: 'main',
  layoutsDir: path.join(__dirname, 'views', 'layouts'),
  partialsDir: path.join(__dirname, 'views', 'partials'),
  helpers: {
  eq: (a, b) => a === b,
  displayName: (name) => name && name.trim() !== '' ? name : 'N/A'
}
}));
app.set('view engine', 'hbs');

// LOAD JSON DATA with async
let airbnbData = [];

async function loadAirbnbData() {
  try {
    const raw = await fs.readFile(
      path.join(__dirname, 'airbnb_with_photos.json'),
      'utf8'
    );
    airbnbData = JSON.parse(raw);
    console.log(`Loaded ${airbnbData.length} records from airbnb_with_photos.json`);
  } catch (err) {
    console.error('Could not load airbnb_with_photos.json', err.message);
  }
}

loadAirbnbData();



// Define route for homepage
app.get('/', function(req, res) {
  // Render index.hbs and pass data object {title: 'Express'}
  res.render('index', { title: 'Express' });
});

// Define route for /users
app.get('/users', function(req, res) {
  res.send('respond with a resource');
});

// /load data display message 
app.get('/data', (req, res) => {
  console.log(airbnbData);
  res.render('data', {
    title: 'All Data',
    message: 'JSON data is loaded and ready!',
    data: airbnbData,
  });
});

// /data/:index show record by index
app.get('/data/:index', (req, res) => {
  const idx = parseInt(req.params.index, 10);
  if (!Number.isNaN(idx) && idx >= 0 && idx < airbnbData.length) {
    const record = airbnbData[idx];
    res.render('dataIndex', { title: 'Data by Index', record });
  } else {
    res
      .status(404)
      .render('error', { title: 'Error', message: 'Invalid index. Record not found.' });
  }
});

// /search/id GET (form) and POST (search)
app.get('/search/id', (req, res) => {
  res.render('searchId', { title: 'Search by Property ID' });
});

app.post(
  '/search/id',
  body('property_id')
    .customSanitizer(value => (value ? value.trim() : ''))
    .notEmpty().withMessage('Property ID is required')
    .isNumeric().withMessage('Property ID must be numeric'),
  (req, res) => {
    const errors = validationResult(req);
    const id = req.body.property_id || '';

    if (!errors.isEmpty()) {
      return res.render('searchId', {
        title: 'Search by Property ID',
        error: errors.array()[0].msg,
        enteredValue: id,  
      });
    }

    const record = airbnbData.find(r => String(r.id) === id);

    if (record) {
      res.render('searchId', {
        title: 'Search by Property ID',
        result: record,
        enteredValue: id,
      });
    } else {
      res.render('searchId', {
        title: 'Search by Property ID',
        error: `Property with ID ${id} not found.`,
        enteredValue: id,
      });
    }
  }
);


// /search/name GET (form) and POST (search)
app.get('/search/name', (req, res) => {
  res.render('searchName', { title: 'Search by Property Name' });
});

app.post(
  '/search/name',
  body('property_name').notEmpty().trim().escape(),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render('searchName', { 
        title: 'Search by Property Name', 
        error: 'Please enter a property name.' 
      });
    }

    const query = (req.body.property_name || '').toLowerCase();
    const matches = airbnbData
  .filter(r => String(r.NAME || '').toLowerCase().includes(query)); 


    if (matches.length > 0) {
      res.render('searchName', {
        title: 'Search Results',
        results: matches,
        query,
      });
    } else {
      res.render('searchName', {
        title: 'Search Results',
        error: `No properties found matching "${query}".`,
      });
    }
  }
);

// /viewData display Airbnb data
app.get('/viewData', (req, res) => {
  const topRecords = airbnbData.slice(0, 100); 
  res.render('viewData', {
    title: 'Top 100 Airbnb Properties',
    data: topRecords
  });
});


// /viewData/clean display Airbnb info, remove records with empty NAME
app.get('/viewData/clean', (req, res) => {
  const cleanData = airbnbData.filter(r => r.NAME && r.NAME.trim() !== '').slice(0, 100);
  res.render('viewDataClean', {
    title: 'Clean Airbnb Properties (Name not empty)',
    data: cleanData
  });
});



// GET /viewData/price - display the price range 
app.get('/viewData/price', (req, res) => {
  res.render('viewPrice', { title: 'Search Properties by Price Range' });
});

// POST /viewData/price - handle form submission
app.post(
  '/viewData/price',
  [
    body('minPrice')
      .notEmpty().withMessage('Minimum price is required')
      .isNumeric().withMessage('Minimum price must be a number')
      .toFloat(), 
    body('maxPrice')
      .notEmpty().withMessage('Maximum price is required')
      .isNumeric().withMessage('Maximum price must be a number')
      .toFloat() 
  ],
  (req, res) => {
    const errors = validationResult(req);

    const min = req.body.minPrice;
    const max = req.body.maxPrice;

    if (!errors.isEmpty()) {
      return res.render('viewPrice', {
        title: 'Search Properties by Price Range',
        error: errors.array()[0].msg,
        minPrice: min,
        maxPrice: max
      });
    }

    const filteredData = airbnbData.filter(record => {
      if (!record.price) return false;
      const priceNumber = parseFloat(record.price.replace(/[^0-9.]/g, ''));
      return priceNumber >= min && priceNumber <= max;
    });

    res.render('viewPrice', {
      title: 'Search Properties by Price Range',
      results: filteredData,
      minPrice: min,
      maxPrice: max
    });
  }
);



// Define route for all undefined URLs (404 handler)
app.get('*', function(req, res) {
  res.render('error', { title: 'Error', message: 'Wrong Route' });
});

// Start server and listen on specified port
app.listen(port, () => {
  console.log(`Example app listening at http://localhost:${port}`)
});
