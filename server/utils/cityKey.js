// Normalize city names for stable equality matching.
function cityKey(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

module.exports = cityKey;
