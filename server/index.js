require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const compileRouter = require('./routes/compile');
const aiReviewRouter = require('./routes/ai-review');

const app = express();
const PORT = process.env.PORT || 3000;

// 3. Middlewares BEFORE routes
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 1. Routes BEFORE static files
app.use('/api/compile', compileRouter);
app.use('/api/ai-review', aiReviewRouter);

// Static files
app.use(express.static(path.join(__dirname, '../public')));

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
