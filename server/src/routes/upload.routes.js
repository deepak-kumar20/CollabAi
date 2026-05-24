const express = require('express');

const controller = require('../controllers/upload.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { upload } = require('../middleware/upload.middleware');

const router = express.Router();

router.use(requireAuth);

router.post('/', upload.single('file'), controller.uploadOne);
router.post('/multiple', upload.array('files', 5), controller.uploadMany);

module.exports = router;
