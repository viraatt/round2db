const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '', trim: true },
  category: {
    type: String,
    enum: ['books', 'tools', 'electronics', 'sports', 'stationery', 'other'],
    required: true
  },
  condition: { type: String, enum: ['new', 'good', 'fair'], required: true },
  imageUrl: { type: String, default: '' },
  status: { type: String, enum: ['available', 'lent', 'returning'], default: 'available' },
  returningRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'Request', default: null }
}, { timestamps: true });

itemSchema.index({ community: 1, category: 1, status: 1 });
itemSchema.index({ title: 'text', description: 'text' });
itemSchema.index({ owner: 1 });

module.exports = mongoose.models.Item || mongoose.model('Item', itemSchema);
