// Estimate ball motion in a fixed-view analysis rectangle. Motion alone supplies
// no team, jersey or player identity.
export function createMotionShutter({ width, height, region }) {
  const { x, y, width: columns, height: rows } = region
  if (![x, y, columns, rows].every(Number.isSafeInteger) || x < 0 || y < 0 ||
      columns < 1 || rows < 1 || x + columns > width || y + rows > height) {
    throw new Error('INVALID_MOTION_REGION')
  }

  let background
  return function observe(pixels, previousBall) {
    const size = columns * rows
    const frame = new Uint8Array(size)
    const moving = new Uint8Array(size)
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const index = row * columns + column
        const offset = ((y + row) * width + x + column) * 3
        const value = (77 * pixels[offset] + 150 * pixels[offset + 1] + 29 * pixels[offset + 2]) >> 8
        frame[index] = value
        // A candidate can be darker or brighter than the fixed court background.
        if (background && Math.abs(value - background[index]) >= 38) moving[index] = 1
      }
    }
    if (!background) {
      background = Float32Array.from(frame)
      return null
    }

    let best = null
    let bestRank = -Infinity
    for (let index = 0; index < size; index++) {
      if (moving[index]) {
        const queue = [index]
        moving[index] = 0
        let totalX = 0
        let totalY = 0
        let minX = columns
        let maxX = 0
        let minY = rows
        let maxY = 0
        for (let next = 0; next < queue.length; next++) {
          const pixel = queue[next]
          const column = pixel % columns
          const row = Math.floor(pixel / columns)
          totalX += column
          totalY += row
          minX = Math.min(minX, column)
          maxX = Math.max(maxX, column)
          minY = Math.min(minY, row)
          maxY = Math.max(maxY, row)
          for (const neighbor of [column > 0 ? pixel - 1 : -1, column < columns - 1 ? pixel + 1 : -1,
            pixel - columns, pixel + columns]) {
            if (!moving[neighbor]) continue
            moving[neighbor] = 0
            queue.push(neighbor)
          }
        }

        const blobWidth = maxX - minX + 1
        const blobHeight = maxY - minY + 1
        const aspect = Math.min(blobWidth, blobHeight) / Math.max(blobWidth, blobHeight)
        const fill = queue.length / (blobWidth * blobHeight)
        const maxDiameter = Math.max(6, Math.min(width, height) / 16)
        if (queue.length < 5 || blobWidth > maxDiameter || blobHeight > maxDiameter ||
            aspect < 0.55 || fill < 0.48) continue
        const point = { x: x + totalX / queue.length, y: y + totalY / queue.length }
        const distance = previousBall ? Math.hypot(point.x - previousBall.x, point.y - previousBall.y) : 0
        const maximumJump = Math.hypot(width, height) / 6
        if (distance > maximumJump) continue
        const confidence = Math.min(0.55, aspect * 0.35 + fill * 0.25)
        const rank = confidence - distance / maximumJump
        if (rank > bestRank) {
          best = { ...point, confidence }
          bestRank = rank
        }
      }
      // Slowly absorb stationary illumination changes while preserving moving objects.
      background[index] += (frame[index] - background[index]) / 32
    }
    return best
  }
}
