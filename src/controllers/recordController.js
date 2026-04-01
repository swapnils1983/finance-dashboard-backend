const mongoose = require('mongoose');
const { Record } = require('../models/Record');

const getRecords = async (req, res, next) => {
  try {
    const {
      type, category, startDate, endDate,
      minAmount, maxAmount, search,
      page = 1, limit = 20,
      sortBy = 'date', sortOrder = 'desc',
    } = req.query;

    const filter = {};
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }
    if (minAmount || maxAmount) {
      filter.amount = {};
      if (minAmount) filter.amount.$gte = Number(minAmount);
      if (maxAmount) filter.amount.$lte = Number(maxAmount);
    }
    if (search) filter.notes = { $regex: search, $options: 'i' };

    const skip = (Number(page) - 1) * Number(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [records, total] = await Promise.all([
      Record.find(filter)
        .populate('createdBy', 'name email')
        .sort(sort).skip(skip).limit(Number(limit)).select('-__v'),
      Record.countDocuments(filter),
    ]);

    res.json({
      success: true, total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: records,
    });
  } catch (error) { next(error); }
};

const getRecordById = async (req, res, next) => {
  try {
    const record = await Record.findById(req.params.id)
      .populate('createdBy', 'name email').select('-__v');
    if (!record) return res.status(404).json({ success: false, message: 'Record not found.' });
    res.json({ success: true, data: record });
  } catch (error) { next(error); }
};

const createRecord = async (req, res, next) => {
  try {
    const { amount, type, category, date, notes } = req.body;
    const record = await Record.create({
      amount, type, category,
      date: date || new Date(),
      notes,
      createdBy: req.user._id,
    });
    await record.populate('createdBy', 'name email');
    res.status(201).json({ success: true, data: record });
  } catch (error) { next(error); }
};

const updateRecord = async (req, res, next) => {
  try {
    const allowedFields = ['amount', 'type', 'category', 'date', 'notes'];
    const updates = {};
    allowedFields.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    if (Object.keys(updates).length === 0)
      return res.status(400).json({ success: false, message: 'No valid fields to update.' });

    const record = await Record.findByIdAndUpdate(req.params.id, updates, {
      new: true, runValidators: true,
    }).populate('createdBy', 'name email').select('-__v');

    if (!record) return res.status(404).json({ success: false, message: 'Record not found.' });
    res.json({ success: true, data: record });
  } catch (error) { next(error); }
};

const deleteRecord = async (req, res, next) => {
  try {
    let oid;
    try { oid = new mongoose.Types.ObjectId(req.params.id); }
    catch { return res.status(400).json({ success: false, message: 'Invalid record ID.' }); }

    const result = await Record.collection.findOneAndUpdate(
      { _id: oid, isDeleted: { $ne: true } },
      { $set: { isDeleted: true } },
      { returnDocument: 'after' }
    );

    if (!result) return res.status(404).json({ success: false, message: 'Record not found.' });
    res.json({ success: true, message: 'Record deleted successfully.' });
  } catch (error) { next(error); }
};

module.exports = { getRecords, getRecordById, createRecord, updateRecord, deleteRecord };
