import { useEffect, useMemo, useRef, useState } from 'react'

export type MapPoint = { latitude: number; longitude: number }
type Props = { restaurant: MapPoint & { name: string }; customer: MapPoint; courier?: MapPoint | null; route?: MapPoint[]; updatedAt?: string | null; simulated?: boolean; completed?: boolean }
const TILE = 256

function project(point: MapPoint, zoom: number) {
  const scale = TILE * 2 ** zoom
  const latitude = Math.max(-85.05112878, Math.min(85.05112878, point.latitude)) * Math.PI / 180
  return { x: (point.longitude + 180) / 360 * scale, y: (1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2 * scale }
}

export default function OpenStreetMapDeliveryMap({ restaurant, customer, courier, route = [], updatedAt, simulated = false, completed = false }: Props) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 720, height: 360 })
  useEffect(() => {
    if (!mapRef.current) return
    const observer = new ResizeObserver(entries => {
      const box = entries[0]?.contentRect
      if (box) setSize({ width: Math.max(320, box.width), height: Math.max(260, box.height) })
    })
    observer.observe(mapRef.current)
    return () => observer.disconnect()
  }, [])

  const map = useMemo(() => {
    const routePoints = route.length > 1 ? route : [restaurant, customer]
    const all = [...routePoints, restaurant, customer, ...(courier ? [courier] : [])]
    const meanLatitude = all.reduce((sum, point) => sum + point.latitude, 0) / all.length
    const spanXKm = Math.max(0.05, (Math.max(...all.map(p => p.longitude)) - Math.min(...all.map(p => p.longitude))) * 111.32 * Math.cos(meanLatitude * Math.PI / 180))
    const spanYKm = Math.max(0.05, (Math.max(...all.map(p => p.latitude)) - Math.min(...all.map(p => p.latitude))) * 111.32)
    const zoom = Math.max(10, Math.min(17, Math.floor(Math.log2(Math.min(size.width * 40075 / (spanXKm * 1.35 * TILE), size.height * 40075 / (spanYKm * 1.35 * TILE))))))
    const projected = all.map(point => project(point, zoom))
    const centerX = (Math.min(...projected.map(point => point.x)) + Math.max(...projected.map(point => point.x))) / 2
    const centerY = (Math.min(...projected.map(point => point.y)) + Math.max(...projected.map(point => point.y))) / 2
    const left = centerX - size.width / 2
    const top = centerY - size.height / 2
    const toScreen = (point: MapPoint) => { const p = project(point, zoom); return { x: p.x - left, y: p.y - top } }
    const tiles: Array<{ x: number; y: number; left: number; top: number }> = []
    const max = 2 ** zoom
    for (let y = Math.floor(top / TILE); y <= Math.floor((top + size.height) / TILE); y++) {
      if (y < 0 || y >= max) continue
      for (let x = Math.floor(left / TILE); x <= Math.floor((left + size.width) / TILE); x++) {
        tiles.push({ x: ((x % max) + max) % max, y, left: x * TILE - left, top: y * TILE - top })
      }
    }
    return { zoom, tiles, toScreen, routePoints }
  }, [restaurant, customer, courier, route, size])

  const from = map.toScreen(restaurant)
  const to = map.toScreen(customer)
  const rider = courier ? map.toScreen(courier) : null
  const line = map.routePoints.map(map.toScreen).map(point => `${point.x},${point.y}`).join(' ')
  return <div ref={mapRef} className="relative h-[360px] w-full overflow-hidden rounded-xl bg-gray-200" aria-label="OpenStreetMap delivery map">
    {map.tiles.map(tile => <img key={`${tile.x}-${tile.y}-${tile.left}`} src={`https://tile.openstreetmap.org/${map.zoom}/${tile.x}/${tile.y}.png`} alt="" aria-hidden="true" draggable={false} className="pointer-events-none absolute h-64 w-64 max-w-none" style={{ left: tile.left, top: tile.top }} loading="lazy" />)}
    <svg viewBox={`0 0 ${size.width} ${size.height}`} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"><polyline points={line} fill="none" stroke="white" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round"/><polyline points={line} fill="none" stroke="#f97316" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><circle cx={from.x} cy={from.y} r="9" fill="#15803d" stroke="white" strokeWidth="3"/><circle cx={to.x} cy={to.y} r="9" fill="#dc2626" stroke="white" strokeWidth="3"/>{rider && <circle className={simulated ? 'courier-marker-simulated' : undefined} cx={rider.x} cy={rider.y} r="12" fill="#ea580c" stroke="white" strokeWidth="4"/>}</svg>
    <div className="absolute left-3 top-3 max-w-[70%] rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-gray-800 shadow">{restaurant.name}</div>
    <div className="absolute bottom-8 left-3 rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-gray-800 shadow">{completed ? 'Delivered at drop-off' : rider ? simulated ? 'Estimated courier location' : 'Courier live location' : 'Waiting for courier GPS'}</div>
    {updatedAt && <div className="absolute bottom-8 right-3 rounded-lg bg-white/95 px-3 py-2 text-xs text-gray-700 shadow">Updated {new Date(updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</div>}
    <div className="absolute bottom-0 right-0 rounded-tl bg-white/95 px-2 py-1 text-[11px] text-gray-700">© <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></div>
  </div>
}
