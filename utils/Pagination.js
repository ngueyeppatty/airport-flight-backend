export const getPaging = (query, defaultLimit = 5) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
};

//export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');