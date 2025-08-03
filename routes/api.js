const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

require('dotenv').config();

// Conexión a MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB conectado'))
  .catch(err => console.error(err));

// Schemas
const replySchema = new mongoose.Schema({
  text: String,
  delete_password: String,
  created_on: { type: Date, default: new Date() },
  reported: { type: Boolean, default: false }
});

const threadSchema = new mongoose.Schema({
  board: String,
  text: String,
  delete_password: String,
  created_on: { type: Date, default: new Date() },
  bumped_on: { type: Date, default: new Date() },
  reported: { type: Boolean, default: false },
  replies: [replySchema]
});

const Thread = mongoose.model('Thread', threadSchema);

// RUTAS THREADS
router.route('/threads/:board')

  .post(async (req, res) => {
    const board = req.params.board;
    const { text, delete_password } = req.body;
    if (!text || !delete_password) return res.status(400).send('missing inputs');

    const newThread = new Thread({
      board,
      text,
      delete_password,
      created_on: new Date(),
      bumped_on: new Date(),
      reported: false,
      replies: []
    });

    try {
      await newThread.save();
      res.redirect(`/b/${board}/`);
    } catch (err) {
      console.error(err);
      res.status(500).send('error');
    }
  })

  .get(async (req, res) => {
    const board = req.params.board;
    try {
      let threads = await Thread.find({ board })
        .sort({ bumped_on: -1 })
        .limit(10)
        .select('-delete_password -reported -replies.delete_password -replies.reported')
        .lean();

      threads = threads.map(thread => {
        const sortedReplies = thread.replies
          .sort((a, b) => new Date(b.created_on) - new Date(a.created_on))
          .slice(0, 3);

        return {
          _id: thread._id.toString(),
          text: thread.text,
          created_on: thread.created_on,
          bumped_on: thread.bumped_on,
          replies: sortedReplies,
          replycount: thread.replies.length
        };
      });

      res.json(threads);
    } catch (err) {
      console.error(err);
      res.status(500).send('error');
    }
  })

  .delete(async (req, res) => {
    const board = req.params.board;
    const { thread_id, delete_password } = req.body;
    if (!thread_id || !delete_password) return res.status(400).send('missing inputs');

    try {
      const thread = await Thread.findOne({ _id: thread_id, board });
      if (!thread) return res.status(404).send('thread not found');

      if (thread.delete_password !== delete_password) {
        return res.status(200).send('incorrect password');
      }

      await Thread.deleteOne({ _id: thread_id });
      res.status(200).send('success');
    } catch (err) {
      console.error(err);
      res.status(500).send('error');
    }
  })

  .put(async (req, res) => {
    const board = req.params.board;
    const { thread_id } = req.body;
    if (!thread_id) return res.status(400).send('missing thread_id');

    try {
      const thread = await Thread.findOneAndUpdate(
        { _id: thread_id, board },
        { reported: true },
        { new: true }
      );
      if (!thread) return res.status(404).send('thread not found');

      res.send('reported');
    } catch (err) {
      console.error(err);
      res.status(500).send('error');
    }
  });

// RUTAS REPLIES
router.route('/replies/:board')

  .post(async (req, res) => {
    const board = req.params.board;
    const { thread_id, text, delete_password } = req.body;
    if (!thread_id || !text || !delete_password) return res.status(400).send('missing inputs');

    try {
      const thread = await Thread.findOne({ _id: thread_id, board });
      if (!thread) return res.status(404).send('thread not found');

      const newReply = {
        text,
        delete_password,
        created_on: new Date(),
        reported: false
      };

      thread.replies.push(newReply);
      thread.bumped_on = newReply.created_on;
      await thread.save();

      //Devolver el thread actualizado
      res.status(200).json(thread);
    } catch (err) {
      console.error(err);
      res.status(500).send('error');
    }
  })

  .get(async (req, res) => {
    const board = req.params.board;
    const thread_id = req.query.thread_id;
    if (!thread_id) return res.status(400).send('missing thread_id');

    try {
      const thread = await Thread.findOne({ _id: thread_id, board })
        .select('-delete_password -reported -replies.delete_password -replies.reported')
        .lean();

      if (!thread) return res.status(404).send('thread not found');

      res.json(thread);
    } catch (err) {
      console.error(err);
      res.status(500).send('error');
    }
  })

  .put(async (req, res) => {
    const board = req.params.board;
    const { thread_id, reply_id } = req.body;
    if (!thread_id || !reply_id) return res.status(400).send('missing inputs');

    try {
      const thread = await Thread.findOne({ _id: thread_id, board });
      if (!thread) return res.status(404).send('thread not found');

      const reply = thread.replies.id(reply_id);
      if (!reply) return res.status(404).send('reply not found');

      reply.reported = true;
      await thread.save();

      res.send('reported');
    } catch (err) {
      console.error(err);
      res.status(500).send('error');
    }
  })

  .delete(async (req, res) => {
    const board = req.params.board;
    const { thread_id, reply_id, delete_password } = req.body;
    if (!thread_id || !reply_id || !delete_password) return res.status(400).send('missing inputs');

    try {
      const thread = await Thread.findOne({ _id: thread_id, board });
      if (!thread) return res.status(404).send('thread not found');

      const reply = thread.replies.id(reply_id);
      if (!reply) return res.status(404).send('reply not found');

      if (reply.delete_password !== delete_password) {
        return res.status(200).send('incorrect password');
      }

      reply.text = '[deleted]';
      await thread.save();

      res.status(200).send('success');
    } catch (err) {
      console.error(err);
      res.status(500).send('error');
    }
  });

module.exports = router;