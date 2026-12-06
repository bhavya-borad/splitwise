import Expense from '../models/Expense';
import Settlement from '../models/Settlement';

// Net balance per user, in paise. Positive = is owed money, negative = owes money.
export const getNetBalances = async (groupId: string) => {
  const [expenses, settlements] = await Promise.all([
    Expense.find({ group: groupId }),
    Settlement.find({ group: groupId }),
  ]);

  const net: Record<string, number> = {};
  const add = (id: string, paise: number) => {
    net[id] = (net[id] || 0) + paise;
  };

  for (const e of expenses) {
    const payer = e.paidBy.toString();
    for (const s of e.splits) {
      const paise = Math.round(s.amountOwed * 100);
      add(payer, paise);               // payer is owed this share
      add(s.user.toString(), -paise);  // participant owes this share
    }
  }

  for (const s of settlements) {
    const paise = Math.round(s.amount * 100);
    add(s.from.toString(), paise);     // payer of the settlement owes less
    add(s.to.toString(), -paise);      // receiver is owed less
  }

  return net;
};