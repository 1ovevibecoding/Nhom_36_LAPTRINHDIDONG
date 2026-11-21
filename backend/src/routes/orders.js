const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { xacThuc, xacThucTuyChon } = require('../middleware/auth');
const c = require('../controllers/orderController');

router.post('/', xacThucTuyChon, asyncHandler(c.taoDon));
router.patch('/:id/trang-thai', xacThuc, asyncHandler(c.doiTrangThai));

module.exports = router;
