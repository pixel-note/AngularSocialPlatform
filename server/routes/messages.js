const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Message = require('../models/Message');
const User = require('../models/User');

// Get messages between current user and other user
router.get('/:userId', auth, async (req, res) => {
  try {
    const otherId = req.params.userId;
    const msgs = await Message.find({
      $or: [
        { from: req.user.id, to: otherId },
        { from: otherId, to: req.user.id }
      ]
    }).sort({ createdAt: 1 }).populate('from to', 'username avatar');
    res.json(msgs);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Send message (to chatbot or actual user)
router.post('/', auth, async (req, res) => {
  try {
    const { to, content } = req.body;
    if (!to || !content) return res.status(400).json({ message: 'Missing fields' });
    const other = await User.findById(to);
    if (!other) return res.status(404).json({ message: 'User not found' });

    const message = new Message({ from: req.user.id, to, content });
    await message.save();
    await message.populate('from to', 'username avatar');

    // Emit real-time notification to recipient
    const io = req.app.locals.io;
    const connectedUsers = req.app.locals.connectedUsers;
    const recipientSocketId = connectedUsers[to];
    if (recipientSocketId) {
      io.to(recipientSocketId).emit('newMessage', {
        from: req.user.id,
        to: to,
        message: message
      });
    }

    // If the recipient is a chatbot (we can identify by username prefix 'bot_'), auto-reply
    if (other.username && other.username.startsWith('bot_')) {
      const reply = new Message({ from: to, to: req.user.id, content: `Echo bot response to: ${content}` });
      await reply.save();
      await reply.populate('from to', 'username avatar');
      return res.json({ message, autoReply: reply });
    }

    res.json({ message });
  } catch (err) {
    res.status(500).send('Server error');
  }
});

module.exports = router;
