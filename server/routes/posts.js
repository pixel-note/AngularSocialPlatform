const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');

// Get posts (feed)
router.get('/', auth, async (req, res) => {
  try {
    // simple feed: posts by user and friends
    const me = await User.findById(req.user.id);
    const ids = [req.user.id, ...(me.friends || [])];
    const posts = await Post.find({ author: { $in: ids } }).sort({ createdAt: -1 }).populate('author', 'username avatar');

    // Attach comments to each post for client convenience
    const Comment = require('../models/Comment');
    const postsWithComments = await Promise.all(posts.map(async (p) => {
      const comments = await Comment.find({ post: p._id }).sort({ createdAt: 1 }).populate('author', 'username avatar');
      const obj = p.toObject ? p.toObject() : p;
      obj.comments = comments;
      return obj;
    }));

    res.json(postsWithComments);
  } catch (err) {
    console.error('Error fetching posts:', err && err.stack || err);
    res.status(500).send('Server error');
  }
});

// Create post with optional image
router.post('/', auth, upload.single('image'), async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ message: 'Content required' });
    
    const postData = { author: req.user.id, content };
    
    // If image file uploaded, convert to base64
    if (req.file) {
      const base64 = req.file.buffer.toString('base64');
      postData.image = `data:${req.file.mimetype};base64,${base64}`;
    }
    
    const post = new Post(postData);
    await post.save();
    await post.populate('author', 'username avatar');
    
    // Emit real-time notification to friends (normalize author & include reactions)
    const me = await User.findById(req.user.id);
    const io = req.app.locals.io;
    const connectedUsers = req.app.locals.connectedUsers;

    const authorObj = (post.author && typeof post.author === 'object')
      ? { _id: post.author._id || post.author, username: post.author.username || '', avatar: post.author.avatar || '' }
      : { _id: post.author, username: '', avatar: '' };

    const emitPayload = {
      _id: post._id,
      id: post._id,
      content: post.content,
      image: post.image,
      author: authorObj,
      reactions: post.reactions || [],
      message: `${authorObj.username || 'Someone'} has made a new post`,
      createdAt: post.createdAt
    };

    // Persist and emit notifications to friends
    const Notification = require('../models/Notification');
    (me.friends || []).forEach(async friendId => {
      try {
        const note = await Notification.create({
          user: friendId,
          actor: req.user.id,
          type: 'post',
          message: emitPayload.message || `${authorObj.username || 'Someone'} has made a new post`,
          data: { postId: post._id, content: post.content }
        });
        const friendSocketId = connectedUsers[friendId.toString()];
        if (friendSocketId) {
          // populate actor for emit
          await note.populate('actor', 'username avatar');
          io.to(friendSocketId).emit('notification', note);
        }
      } catch (e) {
        console.error('Failed to create notification for friend', friendId, e && e.stack || e);
      }
    });
    
    res.json(post);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Get user's posts
router.get('/user/:userId', auth, async (req, res) => {
  try {
    const posts = await Post.find({ author: req.params.userId }).sort({ createdAt: -1 }).populate('author', 'username avatar');
    res.json(posts);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Get single post with comments
router.get('/:id', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate('author', 'username avatar');
    if (!post) return res.status(404).json({ message: 'Post not found' });
    const Comment = require('../models/Comment');
    const comments = await Comment.find({ post: post._id }).sort({ createdAt: 1 }).populate('author', 'username avatar');
    const obj = post.toObject ? post.toObject() : post;
    obj.comments = comments;
    res.json(obj);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Update a post (author only)
router.put('/:id', auth, upload.single('image'), async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.author.toString() !== req.user.id) return res.status(403).json({ message: 'Not authorized' });

    const { content } = req.body;
    if (content !== undefined) post.content = content;

    if (req.file) {
      const base64 = req.file.buffer.toString('base64');
      post.image = `data:${req.file.mimetype};base64,${base64}`;
    }

    await post.save();
    await post.populate('author', 'username avatar');
    res.json(post);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Delete a post (author only)
router.delete('/:id', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.author.toString() !== req.user.id) return res.status(403).json({ message: 'Not authorized' });
    await post.deleteOne();
    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Comment on a post (with optional image)
router.post('/:id/comment', auth, upload.single('image'), async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    const { content } = req.body;
    if (!content) return res.status(400).json({ message: 'Content required' });

    const commentData = { post: post._id, author: req.user.id, content };
    if (req.file) {
      const base64 = req.file.buffer.toString('base64');
      commentData.image = `data:${req.file.mimetype};base64,${base64}`;
    }

    const comment = new Comment(commentData);
    await comment.save();
    await comment.populate('author', 'username avatar');

    // Notify post author
    const io = req.app.locals.io;
    const connectedUsers = req.app.locals.connectedUsers;
    const Notification = require('../models/Notification');
    const authorIdStr = post.author.toString();
    // create notification for post author if commenter isn't the author
    if (authorIdStr !== req.user.id) {
      try {
        const note = await Notification.create({
          user: post.author,
          actor: req.user.id,
          type: 'comment',
          message: `${comment.author.username || 'Someone'} commented: ${comment.content}`,
          data: { postId: post._id, commentId: comment._id, content: comment.content }
        });
        const authorSocketId = connectedUsers[authorIdStr];
        if (authorSocketId) {
          await note.populate('actor', 'username avatar');
          io.to(authorSocketId).emit('notification', note);
        }
      } catch (e) {
        console.error('Failed to create comment notification', e && e.stack || e);
      }
    } else {
      // if commenting on own post, still emit newComment for UI updates (no notification needed)
      const authorSocketId = connectedUsers[authorIdStr];
      if (authorSocketId) io.to(authorSocketId).emit('newComment', { postId: post._id, comment });
    }

    res.json(comment);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// React (heart) to a post - toggle
router.post('/:id/react', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const uid = req.user.id.toString();
    const idx = (post.reactions || []).findIndex(r => r.toString() === uid);
    let action = 'added';
    if (idx !== -1) {
      post.reactions = post.reactions.filter(r => r.toString() !== uid);
      action = 'removed';
    } else {
      post.reactions = post.reactions || [];
      post.reactions.push(req.user.id);
    }
    await post.save();
    await post.populate('author', 'username avatar');

    // Notify post author
    const io = req.app.locals.io;
    const connectedUsers = req.app.locals.connectedUsers;
    const authorSocketId = connectedUsers[post.author.toString()];
    if (authorSocketId) {
        io.to(authorSocketId).emit('postReacted', { postId: post._id, userId: req.user.id, action });
    }

    if (action === 'added') {
      try {
        const Notification = require('../models/Notification');
        const actorUser = await User.findById(req.user.id).select('username');
        const actorName = (actorUser && actorUser.username) ? actorUser.username : 'Someone';
        const note = await Notification.create({
          user: post.author,
          actor: req.user.id,
          type: 'react',
          message: `${actorName} liked your post`,
          data: { postId: post._id }
        });
        
        if (authorSocketId) {
          await note.populate('actor', 'username avatar');
          io.to(authorSocketId).emit('notification', note);
        }
      } catch (e) {
        console.error('Failed to create reaction notification', e && e.stack || e);
      }
    }

    res.json({ postId: post._id, reactions: post.reactions, action });
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Share a post: create a new post on behalf of current user referencing original
router.post('/:id/share', auth, async (req, res) => {
  try {
    const original = await Post.findById(req.params.id).populate('author', 'username avatar');
    if (!original) return res.status(404).json({ message: 'Post not found' });

    const content = req.body.content || `Shared: ${original.content}`;
    const newPost = new Post({ author: req.user.id, content, sharedFrom: original._id });
    // Optionally include original image
    if (original.image) newPost.image = original.image;
    await newPost.save();
    await newPost.populate('author', 'username avatar');

    // Emit real-time notification to current user's friends (same as create)
    const me = await User.findById(req.user.id);
    const io = req.app.locals.io;
    const connectedUsers = req.app.locals.connectedUsers;

    const newAuthorObj = (newPost.author && typeof newPost.author === 'object')
      ? { _id: newPost.author._id || newPost.author, username: newPost.author.username || '', avatar: newPost.author.avatar || '' }
      : { _id: newPost.author, username: '', avatar: '' };

    const sharePayload = {
      _id: newPost._id,
      id: newPost._id,
      content: newPost.content,
      image: newPost.image,
      author: newAuthorObj,
      reactions: newPost.reactions || [],
      message: `${newAuthorObj.username || 'Someone'} has shared a post`,
      createdAt: newPost.createdAt,
      sharedFrom: original._id
    };

    // Persist and emit share notifications to friends
    const Notification = require('../models/Notification');
    (me.friends || []).forEach(async friendId => {
      try {
        const note = await Notification.create({
          user: friendId,
          actor: req.user.id,
          type: 'share',
          message: sharePayload.message || `${newAuthorObj.username || 'Someone'} has shared a post`,
          data: { postId: newPost._id, sharedFrom: original._id }
        });
        const friendSocketId = connectedUsers[friendId.toString()];
        if (friendSocketId) {
          await note.populate('actor', 'username avatar');
          io.to(friendSocketId).emit('notification', note);
        }
      } catch (e) {
        console.error('Failed to create share notification for friend', friendId, e && e.stack || e);
      }
    });

    res.json(newPost);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

module.exports = router;

