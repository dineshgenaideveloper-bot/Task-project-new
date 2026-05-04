const express = require('express');
const User = require('../models/User');
const Document = require('../models/Document');
const auth = require('../middleware/auth');
const router = express.Router();

// Share document with another user
router.post('/:documentId', auth, async (req, res) => {
  try {
    const { email, accessLevel = 'view' } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const document = await Document.findById(req.params.documentId);
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.owner.toString() !== req.userId) {
      return res.status(403).json({ error: 'Only owner can share document' });
    }

    const userToShare = await User.findOne({ email });
    if (!userToShare) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (userToShare._id.toString() === req.userId) {
      return res.status(400).json({ error: 'Cannot share with yourself' });
    }

    // Check if already shared
    const alreadyShared = document.sharedWith.some(
      share => share.user.toString() === userToShare._id.toString()
    );

    if (alreadyShared) {
      return res.status(400).json({ error: 'Document already shared with this user' });
    }

    document.sharedWith.push({
      user: userToShare._id,
      accessLevel
    });

    await document.save();

    res.json({
      message: `Document shared with ${email}`,
      sharedWith: {
        email: userToShare.email,
        name: userToShare.name,
        accessLevel
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to share document' });
  }
});

// Remove sharing access
router.delete('/:documentId/:userId', auth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.owner.toString() !== req.userId) {
      return res.status(403).json({ error: 'Only owner can manage sharing' });
    }

    document.sharedWith = document.sharedWith.filter(
      share => share.user.toString() !== req.params.userId
    );

    await document.save();
    res.json({ message: 'Sharing access removed' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove sharing' });
  }
});

// Get users list for sharing (search)
router.get('/users/search', auth, async (req, res) => {
  try {
    const { query } = req.query;
    if (!query || query.length < 2) {
      return res.json([]);
    }

    const users = await User.find({
      email: { $regex: query, $options: 'i' },
      _id: { $ne: req.userId }
    }).select('email name').limit(5);

    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to search users' });
  }
});

module.exports = router;