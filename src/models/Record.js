const mongoose = require('mongoose');

const CATEGORIES = [
  'salary',
  'freelance',
  'investment',
  'rent',
  'utilities',
  'food',
  'transport',
  'healthcare',
  'entertainment',
  'education',
  'shopping',
  'other',
];

const recordSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    type: {
      type: String,
      required: [true, 'Type is required'],
      enum: {
        values: ['income', 'expense'],
        message: 'Type must be either income or expense',
      },
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: CATEGORIES,
        message: `Category must be one of: ${CATEGORIES.join(', ')}`,
      },
      lowercase: true,
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

recordSchema.pre(/^find/, function () {
  this.where({ isDeleted: { $ne: true } });
});

recordSchema.index({ type: 1, category: 1, date: -1 });
recordSchema.index({ createdBy: 1, date: -1 });

const Record = mongoose.model('Record', recordSchema);

module.exports = { Record, CATEGORIES };
