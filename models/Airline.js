import mongoose from 'mongoose';

const airlineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Airline name is required'],
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Airline code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9]{2,3}$/, 'Code must be 2-3 letters/numbers, like SBA'],
    },
    country: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Airline', airlineSchema);