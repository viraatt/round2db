const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  city: { type: String, required: true, trim: true },
  cityKey: { type: String, required: true, trim: true, lowercase: true },
  communities: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Community' }],
  activeCommunity: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', default: null },
  role: { type: String, enum: ['user', 'admin'], default: 'user' }
}, { timestamps: true });

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
