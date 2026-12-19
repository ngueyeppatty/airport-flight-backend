export const STATUS_FLOW = {
  scheduled: ['boarding', 'delayed', 'cancelled'],
  delayed: ['boarding', 'delayed', 'cancelled'],
  boarding: ['departed', 'delayed', 'cancelled'],
  departed: ['arrived'],
  arrived: [],
  cancelled: [],
};

export const canChange = (from, to) => (STATUS_FLOW[from] || []).includes(to);