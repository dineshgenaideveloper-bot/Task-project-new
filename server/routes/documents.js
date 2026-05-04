const express = require('express');
const multer = require('multer');
const mammoth = require('mammoth');
const fs = require('fs').promises;
const Document = require('../models/Document');
const auth = require('../middleware/auth');
const router = express.Router();

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'text/plain',
      'text/markdown',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Supported: .txt, .md, .docx'), false);
    }
  }
});

// Create document
router.post('/', auth, async (req, res) => {
  try {
    const document = new Document({
      title: req.body.title || 'Untitled Document',
      content: req.body.content || '',
      owner: req.userId
    });
    await document.save();
    res.status(201).json(document);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create document' });
  }
});

// Get all documents (owned and shared)
router.get('/', auth, async (req, res) => {
  try {
    const ownedDocs = await Document.find({ owner: req.userId })
      .select('title lastModified owner sharedWith')
      .populate('owner', 'name email');

    const sharedDocs = await Document.find({
      'sharedWith.user': req.userId
    })
      .select('title lastModified owner sharedWith')
      .populate('owner', 'name email');

    const documents = {
      owned: ownedDocs.map(doc => ({ ...doc.toObject(), type: 'owned' })),
      shared: sharedDocs.map(doc => ({ ...doc.toObject(), type: 'shared' }))
    };

    res.json(documents);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// Get single document
router.get('/:id', auth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('owner', 'name email')
      .populate('sharedWith.user', 'name email');

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Check if user has access
    const isOwner = document.owner._id.toString() === req.userId;
    const isShared = document.sharedWith.some(
      share => share.user._id.toString() === req.userId
    );

    if (!isOwner && !isShared) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(document);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch document' });
  }
});

// Update document
router.put('/:id', auth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Check edit permissions
    const isOwner = document.owner.toString() === req.userId;
    const hasEditAccess = document.sharedWith.some(
      share => share.user.toString() === req.userId && share.accessLevel === 'edit'
    );

    if (!isOwner && !hasEditAccess) {
      return res.status(403).json({ error: 'Edit access denied' });
    }

    const updates = {};
    if (req.body.title !== undefined) updates.title = req.body.title;
    if (req.body.content !== undefined) updates.content = req.body.content;

    const updated = await Document.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true }
    );

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update document' });
  }
});

// Upload file and create document
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    let content = '';

    if (req.file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const result = await mammoth.extractRawText({ path: req.file.path });
      content = result.value;
    } else {
      content = await fs.readFile(req.file.path, 'utf-8');
    }

    const document = new Document({
      title: req.file.originalname.replace(/\.[^/.]+$/, ''),
      content,
      owner: req.userId,
      attachments: [{
        filename: req.file.filename,
        originalName: req.file.originalname,
        path: req.file.path
      }]
    });

    await document.save();
    res.status(201).json(document);
  } catch (error) {
    res.status(500).json({ error: 'Failed to process file upload' });
  }
});

// Delete document
router.delete('/:id', auth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.owner.toString() !== req.userId) {
      return res.status(403).json({ error: 'Only owner can delete document' });
    }

    // Delete attachment files
    for (const attachment of document.attachments) {
      try {
        await fs.unlink(attachment.path);
      } catch (err) {
        // File might not exist, continue
      }
    }

    await Document.findByIdAndDelete(req.params.id);
    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

module.exports = router;