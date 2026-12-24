import mongoose from 'mongoose';
import Document from '../models/Document.js';

const sendError = (res, error, message) => {
  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ message: error.message });
  }
  // Malformed document id
  if (error instanceof mongoose.Error.CastError) {
    return res.status(404).json({ message: 'Document not found' });
  }
  res.status(500).json({ message, error: error.message });
};

export const createDocument = async (req, res) => {
  try {
    const { title, content, status, tags } = req.body;

    if (!title) {
      return res.status(400).json({ message: 'Title is required' });
    }

    const document = await Document.create({
      title,
      content: content || '',
      status: status || 'draft',
      tags: tags || [],
      user: req.user._id,
    });

    res.status(201).json(document);
  } catch (error) {
    sendError(res, error, 'Failed to create document');
  }
};

export const getDocuments = async (req, res) => {
  try {
    const documents = await Document.find({ user: req.user._id }).sort({ updatedAt: -1 });
    res.json(documents);
  } catch (error) {
    sendError(res, error, 'Failed to fetch documents');
  }
};

export const getDocumentById = async (req, res) => {
  try {
    const document = await Document.findOne({ _id: req.params.id, user: req.user._id });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    res.json(document);
  } catch (error) {
    sendError(res, error, 'Failed to fetch document');
  }
};

export const updateDocument = async (req, res) => {
  try {
    const document = await Document.findOne({ _id: req.params.id, user: req.user._id });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const allowedFields = ['title', 'content', 'status', 'tags'];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        document[field] = req.body[field];
      }
    });

    await document.save();
    res.json(document);
  } catch (error) {
    sendError(res, error, 'Failed to update document');
  }
};

export const deleteDocument = async (req, res) => {
  try {
    const document = await Document.findOneAndDelete({ _id: req.params.id, user: req.user._id });

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    sendError(res, error, 'Failed to delete document');
  }
};
