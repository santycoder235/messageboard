const Message = require("../models/message");

exports.postReply = async (req, res) => {
  try {
    const board = req.params.board;
    const thread = await Message.findById(req.body.thread_id);

    if (!thread) return res.status(404).send("Thread not found");

    thread.bumped_on = new Date();
    thread.replies.push({
      text: req.body.text,
      created_on: new Date(),
      delete_password: req.body.delete_password,
      reported: false
    });

    await thread.save();
    res.redirect("/b/" + board + "/" + req.body.thread_id);
  } catch (err) {
    console.error(err);
    res.status(500).json("error");
  }
};

exports.getReply = async (req, res) => {
  try {
    const thread = await Message.findById(req.query.thread_id).lean();

    if (!thread) return res.status(404).send("Thread not found");

    thread.delete_password = undefined;
    thread.reported = undefined;

    thread.replies.forEach(reply => {
      reply.delete_password = undefined;
      reply.reported = undefined;
    });

    res.json(thread);
  } catch (err) {
    console.error(err);
    res.status(500).json("error");
  }
};

exports.deleteReply = async (req, res) => {
  try {
    const thread = await Message.findById(req.body.thread_id);
    if (!thread) return res.status(404).send("Thread not found");

    const reply = thread.replies.id(req.body.reply_id);
    if (!reply) return res.status(404).send("Reply not found");

    if (reply.delete_password !== req.body.delete_password) {
      return res.send("incorrect password");
    }

    reply.text = "[deleted]";
    await thread.save();
    res.send("success");
  } catch (err) {
    console.error(err);
    res.status(500).json("error");
  }
};

exports.putReply = async (req, res) => {
  try {
    const thread = await Message.findById(req.body.thread_id);
    if (!thread) return res.status(404).send("Thread not found");

    const reply = thread.replies.id(req.body.reply_id);
    if (!reply) return res.status(404).send("Reply not found");

    reply.reported = true;
    await thread.save();
    res.send("success");
  } catch (err) {
    console.error(err);
    res.status(500).json("error");
  }
};