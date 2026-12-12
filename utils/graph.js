// routes = [{ origin, destination, durationMin }]  (ids can be ObjectIds or strings)
// returns { airports: [id, id, ...], totalMinutes } or null when there is no way to get there
export const shortestPath = (routes, fromId, toId) => {
  // 1. build the map: airport -> list of places you can fly to directly
  const graph = new Map();
  routes.forEach((r) => {
    const a = String(r.origin);
    if (!graph.has(a)) graph.set(a, []);
    graph.get(a).push({ to: String(r.destination), minutes: r.durationMin });
  });

  // 2. the paper: best known time to each airport
  const best = new Map([[fromId, 0]]);
  const cameFrom = new Map();   // to rebuild the path at the end
  const finished = new Set();

  while (true) {
    // pick the closest airport we have not finished yet
    let current = null;
    for (const [airport, minutes] of best) {
      if (!finished.has(airport) && (current === null || minutes < best.get(current))) current = airport;
    }
    if (current === null) return null;      // nothing left to try: unreachable
    if (current === toId) break;            // the destination is now the closest: done
    finished.add(current);

    // look at every flight leaving it
    for (const edge of graph.get(current) || []) {
      const time = best.get(current) + edge.minutes;
      if (time < (best.has(edge.to) ? best.get(edge.to) : Infinity)) {
        best.set(edge.to, time);
        cameFrom.set(edge.to, current);
      }
    }
  }

  // 3. walk backwards from the destination to build the path
  const airports = [toId];
  while (airports[0] !== fromId) airports.unshift(cameFrom.get(airports[0]));
  return { airports, totalMinutes: best.get(toId) };
};