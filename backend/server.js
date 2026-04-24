/**
 * SRM Full Stack Engineering Challenge - API Server
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const hierarchyProcessor = require('./hierarchyProcessor');  // Using your existing file

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Request logger
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// JSON parsing error handler
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        console.error('Invalid JSON:', err.message);
        return res.status(400).json({
            error: 'Invalid JSON format',
            message: 'Check your request body syntax'
        });
    }
    next();
});

// Health check
app.get('/health', (req, res) => {
    res.status(200).json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        service: 'hierarchy-processor'
    });
});

// Root endpoint
app.get('/', (req, res) => {
    res.status(200).json({
        message: 'SRM Hierarchy Processor API',
        endpoints: {
            post: '/bfhl',
            health: '/health'
        }
    });
});

// Main API endpoint
// Main API endpoint
app.post('/bfhl', (req, res) => {
    const startTime = Date.now();
    
    try {
        const { data } = req.body;
        
        // Validate input
        if (!data) {
            return res.status(400).json({
                error: 'Missing data field',
                expected: { data: [] }
            });
        }
        
        if (!Array.isArray(data)) {
            return res.status(400).json({
                error: 'Data must be an array',
                received: typeof data
            });
        }
        
        // FIXED: Changed from .process to .analyze
        const result = hierarchyProcessor.analyze(data);  // ✅ THIS IS THE FIX
        
        const processingTime = Date.now() - startTime;
        console.log(`Processed ${data.length} items in ${processingTime}ms`);
        
        res.status(200).json(result);
        
    } catch (error) {
        console.error('Processing error:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Endpoint not found',
        available: ['POST /bfhl', 'GET /health', 'GET /']
    });
});

app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
    console.log(`📍 API: http://localhost:${PORT}/bfhl`);
    console.log(`💚 Health: http://localhost:${PORT}/health`);
});

module.exports = app;