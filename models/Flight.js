import mongoose from 'mongoose';

const flightSchema = new mongoose.Schema(
  {
    flightNumber: { type: String, required: [true, 'Flight number is required'], uppercase: true, trim: true },
    route: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
    aircraft: { type: mongoose.Schema.Types.ObjectId, ref: 'Aircraft', required: true },
    departureTime: { type: Date, required: true },
    arrivalTime: { type: Date, required: true },
    gate: { type: String, required: true, trim: true },
        airline: { type: String, required: [true, 'Airline is required'], trim: true },
    terminal: { type: String, trim: true, default: '' },
    statusHistory: [
      {
        _id: false,
        status: { type: String, required: true },
        at: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: ['scheduled', 'boarding', 'delayed', 'departed', 'arrived', 'cancelled'],
      default: 'scheduled',
    },
    price: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

// Arrival must be after departure
flightSchema.pre('validate', async function () {
  if (this.departureTime && this.arrivalTime && this.arrivalTime <= this.departureTime) {
    this.invalidate('arrivalTime', 'Arrival must be after departure');
  }
});

// Make searching by time and by aircraft fast
flightSchema.index({ departureTime: 1 });
flightSchema.index({ aircraft: 1, departureTime: 1 });

export default mongoose.model('Flight', flightSchema);