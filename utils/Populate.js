const AIRPORT_INFO = 'name code city country';

export const flightPopulate = [
  {
    path: 'route',
    populate: [
      { path: 'origin', select: AIRPORT_INFO },
      { path: 'destination', select: AIRPORT_INFO },
    ],
  },
  { path: 'aircraft', select: 'registration model capacity' },
];