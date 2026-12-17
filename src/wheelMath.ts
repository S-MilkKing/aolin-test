export function spinTarget(
  current: number,
  index: number,
  count: number,
  duration: number,
) {
  // Sector zero starts at twelve o'clock. Clockwise rotation moves index i back to the pointer.
  const delta = ((((-360 * index) / count - current) % 360) + 360) % 360;
  return current + 360 * Math.max(1, Math.round(duration / 750)) + delta;
}

export function sectorPath(count: number) {
  const angle = Math.PI / count;
  const x = 126 * Math.sin(angle),
    y = -126 * Math.cos(angle);
  return "M0 0 L" + -x + " " + y + " A126 126 0 0 1 " + x + " " + y + " Z";
}
