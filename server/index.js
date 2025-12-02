require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');

const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const postsRoutes = require('./routes/posts');
const notificationsRoutes = require('./routes/notifications');
const messagesRoutes = require('./routes/messages');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/messages', messagesRoutes);
const { GoogleGenAI } = require('@google/genai');

// Gemini API Setup
const geminiApiKey = process.env.GEMINI_API_KEY;
console.log('Gemini API Key loaded:', geminiApiKey ? 'Yes (length: ' + geminiApiKey.length + ')' : 'No');

if (!geminiApiKey) {
  console.error('WARNING: GEMINI_API_KEY is not set in .env file!');
}

const ai = new GoogleGenAI({ apiKey: geminiApiKey });

app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;
    console.log('Received chat message:', message);

    if (!message) return res.status(400).json({ error: 'Message is required' });

    if (!geminiApiKey) {
      return res.status(500).json({ error: 'Gemini API key not configured' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: message
    });

    const text = response.text;

    console.log('Gemini response:', text.substring(0, 100) + '...');
    res.json({ text });
  } catch (error) {
    console.error('Gemini API Error:');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'Failed to generate response: ' + error.message });
  }
});

// Store connected users by userId
const connectedUsers = {};

io.on('connection', (socket) => {
  socket.on('register', (userId) => {
    connectedUsers[userId] = socket.id;
    console.log(`User ${userId} connected with socket ${socket.id}`);
  });

  socket.on('disconnect', () => {
    for (const userId in connectedUsers) {
      if (connectedUsers[userId] === socket.id) {
        delete connectedUsers[userId];
        console.log(`User ${userId} disconnected`);
        break;
      }
    }
  });

  socket.on('error', (err) => {
    console.error('Socket error:', err);
  });
});

// Export io to use in routes
app.locals.io = io;
app.locals.connectedUsers = connectedUsers;

const PORT = process.env.PORT || 4000;

// Print the effective Mongo URI (do not commit secrets to VCS)
const effectiveUri = process.env.MONGO_URI || 'mongodb://localhost:27017/socialdb';
console.log('Effective MONGO_URI:', effectiveUri);

mongoose.connect(effectiveUri).then(() => {
  console.log('Connected to MongoDB');
  server.listen(PORT, () => console.log('Server listening on port', PORT));
}).catch(err => {
  console.error('MongoDB connection error:');
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
