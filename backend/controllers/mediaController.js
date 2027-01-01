const MediaAsset = require('../models/MediaAsset');
const { findPaged } = require('../utils/paginate');
const { uploadToImagekit, deleteFromImagekit } = require('../utils/media');
const sendError = require('../utils/sendError');

// @desc    Upload an image or PDF to the media library (ImageKit)
// @route   POST /api/media
// @access  Private/Admin
const uploadMedia = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' });
    }

    const uploaded = await uploadToImagekit(req.file, '/mps/media');

    const asset = await MediaAsset.create({
      fileId: uploaded.fileId,
      url: uploaded.url,
      name: req.file.originalname,
      type: req.file.meta.type,
      size: uploaded.size,
      folder: '/mps/media',
      uploadedBy: req.user._id,
    });

    res.status(201).json(asset);
  } catch (error) {
    sendError(req, res, 500, 'Upload failed', error);
  }
};

// @desc    List media assets (optionally ?type=image|pdf)
// @route   GET /api/media
// @access  Private/Admin
const getMedia = async (req, res) => {
  try {
    const filter = {};
    if (['image', 'pdf'].includes(req.query.type)) {
      filter.type = req.query.type;
    }
    const assets = await findPaged(MediaAsset, filter, { createdAt: -1, _id: -1 }, req, res);
    res.json(assets);
  } catch (error) {
    sendError(req, res, 500, 'Failed to load media', error);
  }
};

// @desc    Delete a media asset (removes it from ImageKit too)
// @route   DELETE /api/media/:id
// @access  Private/Admin
const deleteMedia = async (req, res) => {
  try {
    const asset = await MediaAsset.findById(req.params.id);
    if (!asset) {
      return res.status(404).json({ message: 'Media asset not found' });
    }

    await deleteFromImagekit(asset.fileId);
    await asset.deleteOne();

    res.json({ message: 'Media asset deleted' });
  } catch (error) {
    sendError(req, res, 500, 'Failed to delete media', error);
  }
};

module.exports = { uploadMedia, getMedia, deleteMedia };
