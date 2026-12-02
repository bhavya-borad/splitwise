// models/Settlement.ts
import { Schema, model } from 'mongoose';
const settlementSchema = new Schema({
  group: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
  from: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  to: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
}, { timestamps: true });
export default model('Settlement', settlementSchema);