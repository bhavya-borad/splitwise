// models/Expense.ts
import { Schema, model } from 'mongoose';
const expenseSchema = new Schema({
  group: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
  paidBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, required: true },
  amount: { type: Number, required: true },
  splits: [{
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amountOwed: { type: Number, required: true },
  }],
}, { timestamps: true });
export default model('Expense', expenseSchema);

