type Point = { latitude: number; longitude: number };

// Great-circle distance on a sphere using the mean Earth radius in miles.
// Compare before rounding, including the 30-mile boundary.
export function distance(a: Point, b: Point) {
  const radians = Math.PI / 180;
  const lat = Math.sin((b.latitude - a.latitude) * radians / 2);
  const lng = Math.sin((b.longitude - a.longitude) * radians / 2);
  const h = lat * lat + Math.cos(a.latitude * radians) * Math.cos(b.latitude * radians) * lng * lng;
  const radius = 6371.0088 / 1.609344;
  const miles = 2 * radius * Math.asin(Math.sqrt(Math.min(1, h)));
  // Remove only floating-point noise from coordinate subtraction at the edge.
  return Math.abs(miles - 30) <= 4 * radius * Number.EPSILON ? 30 : miles;
}
