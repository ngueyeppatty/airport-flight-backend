import mongoose from 'mongoose';

const aircraftSchema = new mongoose.Schema(
  {
    registration: { type: String, required: [true, 'Registration is required'], unique: true, uppercase: true, trim: true },
    model: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: [1, 'Capacity must be at least 1'] },
    status: { type: String, enum: ['active', 'maintenance', 'retired'], default: 'active' },
  },
  { timestamps: true }
);

export default mongoose.model('Aircraft', aircraftSchema);