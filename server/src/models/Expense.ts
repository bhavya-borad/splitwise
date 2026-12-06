// models/Expense.ts
import { Schema, model } from 'mongoose';
const expenseSchema = new Schema({
  group: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
  paidBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  description: { type: String, required: true },
  amount: { type: Number, required: true },
  splitType: { type: String, enum: ['equal', 'exact', 'percent'], default: 'equal' },
  splits: [{
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amountOwed: { type: Number, required: true },
  }],
}, { timestamps: true });
export default model('Expense', expenseSchema);

