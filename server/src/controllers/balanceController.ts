import { Response } from 'express';
import Group from '../models/Group';
import Settlement from '../models/Settlement';
import { AuthRequest } from '../middlewares/auth';
import { getNetBalances } from '../utils/balances';
import { simplifyDebts } from '../utils/simplify';

export const getBalances = async (req: AuthRequest, res: Response) => {
  try {
    const group = await Group.findOne({ _id: req.params.id, members: req.userId! })
      .populate('members', 'name');
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const net = await getNetBalances(group.id);
    const balances = (group.members as any[]).map((m) => ({
      user: { id: m.id, name: m.name },
      balance: (net[m.id] || 0) / 100,
    }));

    res.json(balances);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

export const addSettlement = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { to, amount } = req.body;

    if (!to || !(amount > 0))
      return res.status(400).json({ message: 'Receiver and a positive amount are required' });
    if (to === userId)
      return res.status(400).json({ message: "You can't settle with yourself" });

    const group = await Group.findOne({ _id: req.params.id, members: userId });
    if (!group) return res.status(404).json({ message: 'Group not found' });

    if (!group.members.some((m) => m.toString() === to))
      return res.status(400).json({ message: 'Receiver is not in this group' });

    const settlement = await Settlement.create({
      group: group._id,
      from: userId,
      to,
      amount,
    });
    res.status(201).json(settlement);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getSettlements = async (req: AuthRequest, res: Response) => {
  try {
    const group = await Group.findOne({ _id: req.params.id, members: req.userId! });
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const settlements = await Settlement.find({ group: group._id })
      .populate('from', 'name')
      .populate('to', 'name')
      .sort({ createdAt: -1 });
    res.json(settlements);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getSettlementPlan = async (req: AuthRequest, res: Response) => {
  try {
    const group = await Group.findOne({ _id: req.params.id, members: req.userId! })
      .populate('members', 'name');
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const names: Record<string, string> = {};
    (group.members as any[]).forEach((m) => (names[m.id] = m.name));

    const net = await getNetBalances(group.id);
    const plan = simplifyDebts(net).map((t) => ({
      from: { id: t.from, name: names[t.from] },
      to: { id: t.to, name: names[t.to] },
      amount: t.amount / 100,
    }));

    res.json(plan);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};