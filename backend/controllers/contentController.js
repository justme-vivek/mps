const Content = require('../models/Content');

const SECTION_ID = /^[a-z0-9-]{1,40}$/;
const MAX_TITLE = 200;
const MAX_BODY = 20000;

const getContentSection = async (req, res) => {
  const { sectionId } = req.params;
  try {
    const content = await Content.findOne({ sectionId });
    if (content) {
      res.json(content);
    } else {
      res.json({ sectionId });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching content' });
  }
};

const updateContentSection = async (req, res) => {
  const { sectionId } = req.params;
  if (!SECTION_ID.test(sectionId)) return res.status(400).json({ message: 'Invalid section' });

  // Only title and content can be changed; anything else in the body is ignored.
  const payload = {};
  for (const [key, max] of [
    ['title', MAX_TITLE],
    ['content', MAX_BODY],
  ]) {
    const value = req.body?.[key];
    if (value === undefined) continue;
    if (typeof value !== 'string' || value.length > max) {
      return res.status(400).json({ message: `${key} must be text up to ${max} characters` });
    }
    payload[key] = value;
  }

  try {
    const updatedSection = await Content.findOneAndUpdate(
      { sectionId },
      { $set: payload },
      { new: true, upsert: true, strict: false }
    );
    res.json(updatedSection);
  } catch (error) {
    res.status(500).json({ message: 'Server error updating content' });
  }
};

module.exports = { getContentSection, updateContentSection };
