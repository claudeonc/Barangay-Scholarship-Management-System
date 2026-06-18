const express = require('express');
const router = express.Router();
const {
  getMyDisbursements,
  updatePaymentDetails,
  withdrawDisbursement
} = require('../controllers/applicant.disbursement.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

router.use(protect);
router.use(authorize('APPLICANT'));

router.get('/', getMyDisbursements);
router.put('/payment-details', updatePaymentDetails);
router.post('/:id/withdraw', withdrawDisbursement);

module.exports = router;
