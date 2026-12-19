import mongoose from 'mongoose';

const airportSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Airport name is required'], trim: true },
    code: {
      type: String,
      required: [true, 'Airport code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z]{3}$/, 'Code must be exactly 3 letters, like DLA'],
    },
    icao: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    gates: { type: [String], default: [] },
    isHub: { type: Boolean, default: false },
    terminals: { type: Number, min: [1, 'An airport needs at least 1 terminal'], default: 1 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

export default mongoose.model('Airport', airportSchema);