// Router.js
const express = require('express'); 
const router = express.Router();
require('dotenv').config();

// 在 Router.js 顶部添加调试信息
console.log('MINIMAX_API_KEY exists:', !!process.env.MINIMAX_API_KEY);
console.log('API Key first few chars:', process.env.MINIMAX_API_KEY?.substring(0, 10));


// 所有需要 API Key 的页面路由
router.get('/', (req, res) => {
    res.render('T2V', { 
        apiKey: process.env.MINIMAX_API_KEY 
    });
});

router.get('/I2V_gen', (req, res) => {
    res.render('I2V_gen', { 
        apiKey: process.env.MINIMAX_API_KEY 
    });
});

router.get('/I2V_upload', (req, res) => {
    res.render('I2V_upload', { 
        apiKey: process.env.MINIMAX_API_KEY 
    });
});

router.get('/I2V_url', (req, res) => {
    res.render('I2V_url', { 
        apiKey: process.env.MINIMAX_API_KEY 
    });
});

router.get('/S2V_gen', (req, res) => {
    res.render('S2V_gen', { 
        apiKey: process.env.MINIMAX_API_KEY 
    });
});

router.get('/S2V_upload', (req, res) => {
    res.render('S2V_upload', { 
        apiKey: process.env.MINIMAX_API_KEY 
    });
});

router.get('/S2V_url', (req, res) => {
    res.render('S2V_url', { 
        apiKey: process.env.MINIMAX_API_KEY 
    });
});

router.get('/Get', (req, res) => {
    res.render('Get', { 
        apiKey: process.env.MINIMAX_API_KEY 
    });
});

module.exports = router;
