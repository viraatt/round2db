const mongoose = require('mongoose');

const communitySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  type: {
    type: String,
    enum: ['college', 'neighbourhood', 'society', 'workplace', 'other'],
    required: true
  },
  city: { type: String, required: true, trim: true },
  cityKey: { type: String, required: true, trim: true, lowercase: true },
  area: { type: String, required: true, trim: true },
  description: { type: String, default: '', trim: true },
  visibility: { type: String, enum: ['public', 'private'], default: 'public', required: true },
  inviteCode: { type: String, required: true, unique: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

communitySchema.index({ city: 1, area: 1 });
communitySchema.index({ cityKey: 1, visibility: 1 });
communitySchema.index({ name: 'text' });

module.exports = mongoose.models.Community || mongoose.model('Community', communitySchema);
