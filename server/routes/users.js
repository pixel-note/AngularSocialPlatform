const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const User = require('../models/User');
const FriendRequest = require('../models/FriendRequest');

// Get current user
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password').populate('friends', 'username email avatar');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// List users (suggested)
router.get('/', auth, async (req, res) => {
  try {
    // return other users excluding self
    const users = await User.find({ _id: { $ne: req.user.id } }).select('-password');
    res.json(users);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Get public profile by id
router.get('/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password').populate('friends', 'username email avatar');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Add or remove friend (after friend request acceptance, users can unfriend)
router.put('/:id/friend', auth, async (req, res) => {
  try {
    const otherId = req.params.id;
    if (otherId === req.user.id || otherId.toString() === req.user.id.toString()) {
      return res.status(400).json({ message: 'Cannot friend yourself' });
    }

    const me = await User.findById(req.user.id);
    const other = await User.findById(otherId);
    if (!other) return res.status(404).json({ message: 'User not found' });

    const otherIdStr = otherId.toString();
    const meIdStr = me.id.toString();
    
    const idx = me.friends.findIndex(f => f.toString() === otherIdStr);
    if (idx !== -1) {
      // remove from both lists (unfriend)
      me.friends = me.friends.filter(f => f.toString() !== otherIdStr);
      other.friends = (other.friends || []).filter(f => f.toString() !== meIdStr);
      await me.save();
      await other.save();
      return res.json({ message: 'Unfriended' });
    } else {
      return res.status(400).json({ message: 'Not friends. Send a friend request instead.' });
    }
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Update profile (bio, avatar file upload, banner)
router.put('/profile', auth, upload.fields([{ name: 'avatar', maxCount: 1 }, { name: 'banner', maxCount: 1 }]), async (req, res) => {
  try {
    const { bio } = req.body;
    const updates = { bio };
    
    // If avatar file uploaded, convert to base64
    if (req.files?.avatar?.[0]) {
      const file = req.files.avatar[0];
      const base64 = file.buffer.toString('base64');
      updates.avatar = `data:${file.mimetype};base64,${base64}`;
    }
    
    // If banner file uploaded, convert to base64
    if (req.files?.banner?.[0]) {
      const file = req.files.banner[0];
      const base64 = file.buffer.toString('base64');
      updates.banner = `data:${file.mimetype};base64,${base64}`;
    }
    
    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true }).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Send friend request
router.post('/:id/friend-request', auth, async (req, res) => {
  try {
    if (req.params.id === req.user.id || req.params.id.toString() === req.user.id.toString()) {
      return res.status(400).json({ message: 'Cannot request yourself' });
    }
    const exists = await FriendRequest.findOne({ from: req.user.id, to: req.params.id, status: 'pending' });
    if (exists) return res.status(400).json({ message: 'Request already sent' });
    
    // Validate recipient exists
    const recipient = await User.findById(req.params.id);
    if (!recipient) return res.status(404).json({ message: 'User not found' });
    
    const freq = new FriendRequest({ from: req.user.id, to: req.params.id });
    await freq.save();
    await freq.populate('from', 'username avatar email');
    
    console.log('Friend request created:', { from: req.user.id, to: req.params.id, reqId: freq._id });
    
    // Persist a notification for the recipient and emit real-time updates
    const io = req.app.locals.io;
    const connectedUsers = req.app.locals.connectedUsers;
    const recipientSocketId = connectedUsers[req.params.id];
    console.log('Sending to socket:', recipientSocketId, 'for user:', req.params.id);

    try {
      const Notification = require('../models/Notification');
      const note = await Notification.create({
        user: req.params.id,
        actor: req.user.id,
        type: 'friend_request',
        message: `${freq.from.username || 'Someone'} sent you a friend request`,
        data: { requestId: freq._id }
      });
      await note.populate('actor', 'username avatar');

      // Emit both a lightweight friendRequestReceived event and the persisted notification
      if (recipientSocketId) {
        io.to(recipientSocketId).emit('friendRequestReceived', {
          _id: freq._id,
          from: freq.from,
          to: req.params.id,
          status: 'pending'
        });
        io.to(recipientSocketId).emit('notification', note);
      }
    } catch (e) {
      console.error('Failed to create friend-request notification', e && e.stack || e);
      // fallback: still emit the friendRequestReceived event
      if (recipientSocketId) {
        io.to(recipientSocketId).emit('friendRequestReceived', {
          _id: freq._id,
          from: freq.from,
          to: req.params.id,
          status: 'pending'
        });
      }
    }
    
    res.json(freq);
  } catch (err) { 
    console.error('Friend request error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get incoming friend requests
router.get('/requests/incoming', auth, async (req, res) => {
  try {
    const reqs = await FriendRequest.find({ to: req.user.id, status: 'pending' }).populate('from', 'username avatar email');
    res.json(reqs);
  } catch (err) { res.status(500).send('Server error'); }
});

// Get sent friend requests
router.get('/requests/sent', auth, async (req, res) => {
  try {
    const reqs = await FriendRequest.find({ from: req.user.id, status: 'pending' }).populate('to', 'username avatar email');
    res.json(reqs);
  } catch (err) { res.status(500).send('Server error'); }
});

// Accept friend request (from :id -> current user)
router.post('/:id/friend-request/accept', auth, async (req, res) => {
  try {
    const fromId = req.params.id;
    const reqDoc = await FriendRequest.findOne({ from: fromId, to: req.user.id, status: 'pending' });
    if (!reqDoc) return res.status(404).json({ message: 'Friend request not found' });

    // add each to other's friends list
    const me = await User.findById(req.user.id);
    const other = await User.findById(fromId);
    if (!other) return res.status(404).json({ message: 'User not found' });

    const otherIdStr = other.id.toString();
    const meIdStr = me.id.toString();
    
    if (!me.friends.some(f => f.toString() === otherIdStr)) me.friends.push(other.id);
    if (!other.friends.some(f => f.toString() === meIdStr)) other.friends.push(me.id);

    await me.save();
    await other.save();

    // mark request accepted
    reqDoc.status = 'accepted';
    await reqDoc.save();

    const updatedMe = await User.findById(req.user.id).select('-password').populate('friends', 'username email avatar');
    const updatedOther = await User.findById(fromId).select('-password').populate('friends', 'username email avatar');
    
    console.log('Friend request accepted:', { from: fromId, to: req.user.id, updatedMe: updatedMe._id, updatedOther: updatedOther._id });
    // Emit real-time notifications
    const io = req.app.locals.io;
    const connectedUsers = req.app.locals.connectedUsers;
    const requesterSocketId = connectedUsers[fromId];
    // Notify only the involved users that the request should be removed
    const accepterSocketId = connectedUsers[req.user.id];
    if (requesterSocketId) {
      // emit the updated user object for the requester so their UI syncs immediately
      io.to(requesterSocketId).emit('friendRequestAccepted', {
        userId: req.user.id,
        updatedUser: updatedOther  // requester's updated data with new friend added
      });
      // create and send a persistent notification to the requester
      try {
        const Notification = require('../models/Notification');
        const note = await Notification.create({
          user: fromId,
          actor: req.user.id,
          type: 'friend_request',
          message: `${updatedMe.username || 'Someone'} accepted your friend request`,
          data: { acceptedBy: req.user.id }
        });
        await note.populate('actor', 'username avatar');
        io.to(requesterSocketId).emit('notification', note);
      } catch (e) {
        console.error('Failed to create friend-accept notification', e && e.stack || e);
      }
      // also send a 'friendsUpdated' event containing the requester's fresh record
      try {
        io.to(requesterSocketId).emit('friendsUpdated', { user: updatedOther });
      } catch (e) { /* ignore */ }
    }

    // Tell both parties to remove the pending request entry (if connected)
    if (accepterSocketId) {
      io.to(accepterSocketId).emit('friendRequestRemoved', {
        requestFrom: fromId,
        requestTo: req.user.id
      });
      // also send the accepter their updated user object to keep UI in sync
      try { io.to(accepterSocketId).emit('friendsUpdated', { user: updatedMe }); } catch (e) { /* ignore */ }
    }
    if (requesterSocketId) {
      io.to(requesterSocketId).emit('friendRequestRemoved', {
        requestFrom: fromId,
        requestTo: req.user.id
      });
    }
    
    res.json(updatedMe);
  } catch (err) { res.status(500).send('Server error'); }
});

// Reject friend request
router.post('/:id/friend-request/reject', auth, async (req, res) => {
  try {
    const fromId = req.params.id;
    const reqDoc = await FriendRequest.findOne({ from: fromId, to: req.user.id, status: 'pending' });
    if (!reqDoc) return res.status(404).json({ message: 'Friend request not found' });
    reqDoc.status = 'rejected';
    await reqDoc.save();
    
    // Emit real-time notifications to remove request
    const io = req.app.locals.io;
    const connectedUsers = req.app.locals.connectedUsers;
    const requesterSocketId = connectedUsers[fromId];
    
    // Notify both involved sockets (if connected) to remove pending entries
    const accepterSocketId = connectedUsers[req.user.id];
    if (accepterSocketId) {
      io.to(accepterSocketId).emit('friendRequestRemoved', { requestFrom: fromId, requestTo: req.user.id });
    }
    if (requesterSocketId) {
      io.to(requesterSocketId).emit('friendRequestRemoved', { requestFrom: fromId, requestTo: req.user.id });
      io.to(requesterSocketId).emit('friendRequestRejected', { userId: req.user.id });
    }
    
    res.json({ message: 'Request rejected' });
  } catch (err) { res.status(500).send('Server error'); }
});

module.exports = router;
