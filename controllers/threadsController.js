const Message = require("../models/message").Message;

exports.postThread = async (req, res) => {
  const board = req.params.board;
  const { text, delete_password } = req.body;

  if (!text || !delete_password) return res.status(400).send("Missing fields");

  try {
    const newThread = await Message.create({
      board,
      text,
      created_on: new Date(),
      bumped_on: new Date(),
      reported: false,
      delete_password,
      replies: []
    });

    // Devuelve los datos del thread como espera FCC
    return res.status(200).json({
      _id: newThread._id,
      text: newThread.text,
      created_on: newThread.created_on,
      bumped_on: newThread.bumped_on,
      replies: []
    });
  } catch (err) {
    console.error(err);
    return res.status(500).send("Error creating thread");
  }
};

exports.getThread = async (req, res) => {
  const board = req.params.board;

  try {
    const threads = await Message.find({ board })
      .sort({ bumped_on: -1 })
      .limit(10)
      .lean();

    threads.forEach(thread => {
      thread.replycount = thread.replies.length;

      // Ordenar por created_on descendente
      thread.replies = thread.replies
        .sort((a, b) => new Date(b.created_on) - new Date(a.created_on))
        .slice(0, 3)
        .map(reply => ({
          _id: reply._id,
          text: reply.text,
          created_on: reply.created_on
        }));

      delete thread.delete_password;
      delete thread.reported;
    });

    return res.json(threads);
  } catch (err) {
    console.error(err);
    return res.status(500).send("Error getting threads");
  }
};

exports.deleteThread = async (req, res) => {
  const { thread_id, delete_password } = req.body;

  try {
    const thread = await Message.findById(thread_id);
    if (!thread) return res.status(404).send("Thread not found");

    if (thread.delete_password !== delete_password) {
      return res.send("incorrect password");
    }

    await Message.deleteOne({ _id: thread_id });
    return res.send("success");
  } catch (err) {
    console.error(err);
    return res.status(500).send("Error deleting thread");
  }
};

exports.putThread = async (req, res) => {
  const { thread_id } = req.body;

  try {
    const thread = await Message.findById(thread_id);
    if (!thread) return res.status(404).send("Thread not found");

    thread.reported = true;
    await thread.save();
    return res.send("reported");
  } catch (err) {
    console.error(err);
    return res.status(500).send("Error reporting thread");
  }
};