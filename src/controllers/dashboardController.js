const { Record } = require('../models/Record');

const getSummary = async (req, res, next) => {
  try {
    const result = await Record.aggregate([
      { $match: { isDeleted: { $ne: true } } },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    const summary = { totalIncome: 0, totalExpenses: 0, incomeCount: 0, expenseCount: 0 };
    result.forEach((r) => {
      if (r._id === 'income') {
        summary.totalIncome = r.total;
        summary.incomeCount = r.count;
      } else if (r._id === 'expense') {
        summary.totalExpenses = r.total;
        summary.expenseCount = r.count;
      }
    });

    summary.netBalance = summary.totalIncome - summary.totalExpenses;
    summary.totalTransactions = summary.incomeCount + summary.expenseCount;

    res.json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
};

const getCategoryTotals = async (req, res, next) => {
  try {
    const { type } = req.query; // optional filter: income | expense
    const matchStage = { isDeleted: { $ne: true } };
    if (type) matchStage.type = type;

    const result = await Record.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { category: '$category', type: '$type' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
      {
        $project: {
          _id: 0,
          category: '$_id.category',
          type: '$_id.type',
          total: 1,
          count: 1,
        },
      },
    ]);

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

const getMonthlyTrends = async (req, res, next) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();

    const result = await Record.aggregate([
      {
        $match: {
          isDeleted: { $ne: true },
          date: {
            $gte: new Date(`${year}-01-01`),
            $lte: new Date(`${year}-12-31`),
          },
        },
      },
      {
        $group: {
          _id: { month: { $month: '$date' }, type: '$type' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.month': 1 } },
    ]);

    
    const months = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      monthName: new Date(year, i, 1).toLocaleString('default', { month: 'short' }),
      income: 0,
      expenses: 0,
      net: 0,
    }));

    result.forEach(({ _id, total }) => {
      const m = months[_id.month - 1];
      if (_id.type === 'income') m.income = total;
      else if (_id.type === 'expense') m.expenses = total;
    });

    months.forEach((m) => {
      m.net = m.income - m.expenses;
    });

    res.json({ success: true, year, data: months });
  } catch (error) {
    next(error);
  }
};

const getWeeklyTrends = async (req, res, next) => {
  try {
    const now = new Date();
    const twelveWeeksAgo = new Date(now);
    twelveWeeksAgo.setDate(now.getDate() - 84);

    const result = await Record.aggregate([
      {
        $match: {
          isDeleted: { $ne: true },
          date: { $gte: twelveWeeksAgo },
        },
      },
      {
        $group: {
          _id: {
            week: { $isoWeek: '$date' },
            year: { $isoWeekYear: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.week': 1 } },
    ]);

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

const getRecentActivity = async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 10, 50);

    const records = await Record.find()
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('-__v');

    res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSummary, getCategoryTotals, getMonthlyTrends, getWeeklyTrends, getRecentActivity };
