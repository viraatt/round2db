const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true },
  borrower: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fromDate: { type: Date, required: true },
  toDate: { type: Date, required: true },
  message: { type: String, default: '', trim: true },
  status: {
    type: String,
    enum: ['pending', 'approved', 'declined', 'cancelled', 'picked_up', 'returning', 'returned'],
    default: 'pending'
  }
}, { timestamps: true });

requestSchema.index({ borrower: 1, status: 1 });
requestSchema.index({ owner: 1, status: 1 });
requestSchema.index({ item: 1, status: 1 });

module.exports = mongoose.models.Request || mongoose.model('Request', requestSchema);
