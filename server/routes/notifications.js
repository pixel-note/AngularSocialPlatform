const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Notification = require('../models/Notification');

// Get notifications for current user
router.get('/', auth, async (req, res) => {
  try {
    const notes = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).populate('actor', 'username avatar');
    res.json(notes);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Delete a single notification
router.delete('/:id', auth, async (req, res) => {
  try {
    const note = await Notification.findById(req.params.id);
    if (!note) return res.status(404).json({ message: 'Not found' });
    if (note.user.toString() !== req.user.id) return res.status(403).json({ message: 'Not authorized' });
    await note.deleteOne();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Delete all notifications for current user
router.delete('/', auth, async (req, res) => {
  try {
    await Notification.deleteMany({ user: req.user.id });
    res.json({ message: 'All deleted' });
  } catch (err) {
    res.status(500).send('Server error');
  }
});

module.exports = router;
