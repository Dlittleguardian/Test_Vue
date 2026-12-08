/** Small 3D helpers for the sector globe. Matrices are 3×3, row-major, length 9. */
export type Vec3 = [number, number, number]
export type Mat3 = number[]

export const IDENTITY: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1]
export const DEG = Math.PI / 180

export const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

export const addNorm = (p: Vec3, o: Vec3): Vec3 => norm([p[0] + o[0], p[1] + o[1], p[2] + o[2]])

export const apply = (M: Mat3, v: Vec3): Vec3 => [
  M[0] * v[0] + M[1] * v[1] + M[2] * v[2],
  M[3] * v[0] + M[4] * v[1] + M[5] * v[2],
  M[6] * v[0] + M[7] * v[1] + M[8] * v[2],
]

export const multiply = (A: Mat3, B: Mat3): Mat3 => {
  const out: Mat3 = []
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      out.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c])
  return out
}

/** Rotation of `angle` radians around `axis` (Rodrigues). */
export const rotation = (axis: Vec3, angle: number): Mat3 => {
  const [x, y, z] = norm(axis)
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const t = 1 - c
  return [
    c + x * x * t, x * y * t - z * s, x * z * t + y * s,
    y * x * t + z * s, c + y * y * t, y * z * t - x * s,
    z * x * t - y * s, z * y * t + x * s, c + z * z * t,
  ]
}

/** Re-orthonormalise so many small rotations don't slowly distort the globe. */
export const orthonormalize = (M: Mat3): Mat3 => {
  const a = norm([M[0], M[1], M[2]])
  const d = a[0] * M[3] + a[1] * M[4] + a[2] * M[5]
  const b = norm([M[3] - d * a[0], M[4] - d * a[1], M[5] - d * a[2]])
  const c = cross(a, b)
  return [...a, ...b, ...c]
}

/** Rotation that turns direction `v` (unit) part-way towards the viewer (0, 0, 1). */
export const turnToFront = (M: Mat3, home: Vec3, fraction: number): { M: Mat3; angle: number } => {
  const v = norm(apply(M, home))
  const angle = Math.acos(Math.max(-1, Math.min(1, v[2])))
  if (angle < 1e-4) return { M, angle }
  const axis: Vec3 = Math.hypot(v[0], v[1]) < 1e-6 ? [0, 1, 0] : [v[1], -v[0], 0]
  return { M: multiply(rotation(axis, angle * fraction), M), angle }
}

/** Evenly spread `n` unit vectors over a sphere (Fibonacci lattice). */
export const fibonacciSphere = (n: number): Vec3[] =>
  Array.from({ length: n }, (_, i) => {
    const y = 1 - ((i + 0.5) * 2) / n
    const r = Math.sqrt(1 - y * y)
    const phi = i * Math.PI * (3 - Math.sqrt(5))
    return norm([Math.cos(phi) * r, y, Math.sin(phi) * r])
  })

/** Seeded random numbers so the layout is identical on every page load. */
export const seededRandom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
