import mongoose from 'mongoose';

const routeSchema = new mongoose.Schema(
  {
    origin: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', required: true },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', required: true },
    distanceKm: { type: Number, required: true, min: [1, 'Distance must be positive'] },
    durationMin: { type: Number, required: true, min: [1, 'Duration must be positive'] },
  },
  { timestamps: true }
);

// The same pair cannot exist twice
routeSchema.index({ origin: 1, destination: 1 }, { unique: true });

// A route cannot start and end at the same airport
routeSchema.pre('validate', async function () {
  if (this.origin && this.destination && this.origin.equals(this.destination)) {
    this.invalidate('destination', 'Origin and destination must be different');
  }
});

export default mongoose.model('Route', routeSchema);