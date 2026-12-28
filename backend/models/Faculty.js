const mongoose = require('mongoose');

const facultySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    designation: { type: String, required: [true, 'Designation is required'], trim: true },
    photoUrl: { type: String, required: [true, 'Photo is required'] },
    fileId: { type: String }, // ImageKit fileId for deletion
    bio: { type: String, default: '' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// matches the list sort (and status/type filter) used by findPaged
facultySchema.index({ order: 1, createdAt: -1 });

module.exports = mongoose.model('Faculty', facultySchema);
