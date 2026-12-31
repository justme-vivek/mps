const Settings = require('../models/Settings');

// Only these text fields can be changed; anything else in the body is ignored.
const EDITABLE = ['schoolName', 'email', 'phone', 'address', 'website'];
const MAX_LEN = 500;

exports.getGlobalSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne({ isGlobal: true });
    if (!settings) {
      settings = await Settings.create({ isGlobal: true });
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching settings' });
  }
};

exports.updateGlobalSettings = async (req, res) => {
  try {
    const changes = {};
    for (const key of EDITABLE) {
      const value = req.body?.[key];
      if (value === undefined) continue;
      if (typeof value !== 'string' || value.length > MAX_LEN) {
        return res.status(400).json({ message: `${key} must be text up to ${MAX_LEN} characters` });
      }
      changes[key] = value.trim();
    }
    const settings = await Settings.findOneAndUpdate(
      { isGlobal: true },
      { $set: changes },
      { new: true, upsert: true, strict: false }
    );
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: 'Server error updating settings' });
  }
};
