import { Response } from 'express';
import Group from '../models/Group';
import User from '../models/User';
import { AuthRequest } from '../middlewares/auth';
import { getNetBalances } from '../utils/balances';

// Create a group (creator becomes the first member)
export const createGroup = async (req: AuthRequest, res: Response) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'Group name is required' });

    const group = await Group.create({
      name,
      members: [req.userId!],
      createdBy: req.userId,
    });
    res.status(201).json(group);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all groups I'm part of
export const getMyGroups = async (req: AuthRequest, res: Response) => {
  try {
    const groups = await Group.find({ members: req.userId })
      .populate('members', 'name email')
      .sort({ createdAt: -1 });
    res.json(groups);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get one group (only if I'm a member)
export const getGroup = async (req: AuthRequest, res: Response) => {
  try {
    const group = await Group.findOne({ _id: req.params.id, members: req.userId })
      .populate('members', 'name email');
    if (!group) return res.status(404).json({ message: 'Group not found' });
    res.json(group);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Add a member by email (only existing members can add)
export const addMember = async (req: AuthRequest, res: Response) => {
  try {
    const { email } = req.body;
    const group = await Group.findOne({ _id: req.params.id, members: req.userId });
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'No user with that email' });

    if (group.members.some((m) => m.toString() === user.id))
      return res.status(400).json({ message: 'Already a member' });

    group.members.push(user._id);
    await group.save();
    await group.populate('members', 'name email');
    res.json(group);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Leave a group
export const leaveGroup = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const group = await Group.findOne({ _id: req.params.id, members: userId });
    if (!group) return res.status(404).json({ message: 'Group not found' });

    // Last member leaving: delete the group
    if (group.members.length === 1) {
      await group.deleteOne();
      return res.json({ message: 'You were the last member, group deleted' });
    }


    const net = await getNetBalances(group.id);
    if ((net[userId] || 0) !== 0)
        return res.status(400).json({ message: 'Settle your balance before leaving' });

    const update: any = { $pull: { members: userId } };

    // If the creator leaves, hand ownership to another member
    if (group.createdBy.toString() === userId) {
      const next = group.members.find((m) => m.toString() !== userId);
      update.$set = { createdBy: next };
    }

    await Group.updateOne({ _id: group._id }, update);
    res.json({ message: 'You left the group' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};