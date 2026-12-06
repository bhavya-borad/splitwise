import { Response } from 'express';
import Group from '../models/Group';
import Expense from '../models/Expense';
import { AuthRequest } from '../middlewares/auth';

type SplitResult = { splits?: { user: string; amountOwed: number }[]; error?: string };

const toPaise = (n: number) => Math.round(n * 100);

const equalSplit = (total: number, users: string[]): SplitResult => {
  const base = Math.floor(total / users.length);
  const rem = total % users.length;
  return {
    splits: users.map((user, i) => ({
      user,
      amountOwed: (base + (i < rem ? 1 : 0)) / 100,
    })),
  };
};

const exactSplit = (total: number, items: { user: string; amount: number }[]): SplitResult => {
  const paise = items.map((s) => toPaise(s.amount));
  if (paise.some((p) => !(p > 0))) return { error: 'Each amount must be positive' };
  if (paise.reduce((a, b) => a + b, 0) !== total)
    return { error: 'Exact amounts must add up to the total' };
  return { splits: items.map((s, i) => ({ user: s.user, amountOwed: paise[i] / 100 })) };
};

const percentSplit = (total: number, items: { user: string; percent: number }[]): SplitResult => {
  if (items.some((s) => !(s.percent > 0))) return { error: 'Each percent must be positive' };
  const sum = items.reduce((a, s) => a + s.percent, 0);
  if (Math.abs(sum - 100) > 0.01) return { error: 'Percentages must add up to 100' };

  // floor each share, then hand leftover paise to the largest fractions
  const raw = items.map((s) => (total * s.percent) / 100);
  const shares = raw.map(Math.floor);
  let left = total - shares.reduce((a, b) => a + b, 0);
  raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac)
    .forEach(({ i }) => { if (left-- > 0) shares[i]++; });

  return { splits: items.map((s, i) => ({ user: s.user, amountOwed: shares[i] / 100 })) };
};

export const addExpense = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { description, amount, paidBy, splitType = 'equal', splitAmong, splits: input } = req.body;

    if (!description || !(amount > 0))
      return res.status(400).json({ message: 'Description and a positive amount are required' });

    const group = await Group.findOne({ _id: req.params.id, members: userId });
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const memberIds = group.members.map((m) => m.toString());
    const payer = paidBy || userId;
    const total = toPaise(amount);

    let result: SplitResult;
    let involved: string[];

    if (splitType === 'equal') {
      involved = splitAmong?.length ? splitAmong : memberIds;
      result = equalSplit(total, involved);
    } else if (splitType === 'exact' || splitType === 'percent') {
      if (!Array.isArray(input) || !input.length)
        return res.status(400).json({ message: 'splits array is required' });
      involved = input.map((s: any) => s.user);
      result = splitType === 'exact' ? exactSplit(total, input) : percentSplit(total, input);
    } else {
      return res.status(400).json({ message: 'splitType must be equal, exact or percent' });
    }

    if (result.error) return res.status(400).json({ message: result.error });

    if (new Set(involved).size !== involved.length)
      return res.status(400).json({ message: 'Duplicate users in split' });
    if (![payer, ...involved].every((id) => memberIds.includes(id)))
      return res.status(400).json({ message: 'All users must be group members' });

    const expense = await Expense.create({
      group: group._id,
      paidBy: payer,
      createdBy: userId,
      description,
      amount,
      splitType,
      splits: result.splits,
    });

    res.status(201).json(expense);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getExpenses = async (req: AuthRequest, res: Response) => {
  try {
    const group = await Group.findOne({ _id: req.params.id, members: req.userId! });
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const expenses = await Expense.find({ group: group._id })
      .populate('paidBy', 'name')
      .populate('splits.user', 'name')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.json(expenses);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteExpense = async (req: AuthRequest, res: Response) => {
  try {
    const expense = await Expense.findById(req.params.expenseId);
    if (!expense) return res.status(404).json({ message: 'Expense not found' });

    const uid = req.userId;
    const isPayer = expense.paidBy.toString() === uid;
    const isCreator = expense.createdBy?.toString() === uid;

    const group = await Group.findOne({ _id: expense.group, members: req.userId! });
    if (!group) return res.status(403).json({ message: 'Not a member of this group' });
    
    if (!isPayer && !isCreator)
        return res.status(403).json({ message: 'Only the payer or creator can delete this expense' });

    await expense.deleteOne();
    
    res.json({ message: 'Expense deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};