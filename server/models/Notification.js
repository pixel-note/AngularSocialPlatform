const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // recipient
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // who triggered
  type: { type: String, enum: ['post','comment','react','share','friend_request'], required: true },
  message: { type: String },
  data: { type: mongoose.Schema.Types.Mixed },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Notification', NotificationSchema);
