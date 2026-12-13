'use client'

import { useEffect, useRef, useState } from 'react'
import type { TripDay } from '@trippath/types'
import 'maplibre-gl/dist/maplibre-gl.css'

const palette = ['#176b60', '#874e32', '#4f548f', '#875076', '#295b83']

export function RouteMap({ days, styleUrl, label, note, unavailable }: {
  days: TripDay[]
  styleUrl: string
  label: string
  note: string
  unavailable: string
}) {
  const container = useRef<HTMLDivElement>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let cancel = false
    let dispose: (() => void) | undefined
    const element = container.current
    if (!element) return
    void import('maplibre-gl').then(({ Map, Marker, LngLatBounds, NavigationControl }) => {
      if (cancel) return
      const bounds = new LngLatBounds()
      const map = new Map({ container: element, style: styleUrl, center: [0, 0], zoom: 2, scrollZoom: false })
      dispose = () => map.remove()
      map.on('error', () => { if (!map.isStyleLoaded()) setError(true) })
      map.addControl(new NavigationControl({ showCompass: false }), 'top-right')
      const features: { type: 'Feature'; properties: { color: string }; geometry: { type: 'LineString'; coordinates: number[][] } }[] = []
      days.forEach((day, dayIndex) => {
        const color = palette[dayIndex % palette.length]
        let previous: [number, number] | null = null
        day.stops.forEach((stop, stopIndex) => {
          if (!stop.coordinates) {
            previous = null
            return
          }
          const coordinate: [number, number] = [stop.coordinates.longitude, stop.coordinates.latitude]
          bounds.extend(coordinate)
          if (previous) features.push({
            type: 'Feature',
            properties: { color },
            geometry: { type: 'LineString', coordinates: [previous, coordinate] },
          })
          previous = coordinate
          const pin = document.createElement('button')
          pin.type = 'button'
          pin.className = 'map-pin'
          pin.style.backgroundColor = color
          pin.textContent = String(stopIndex + 1)
          pin.setAttribute('aria-label', dayIndex + 1 + '.' + (stopIndex + 1) + ' ' + stop.name)
          pin.addEventListener('click', () => {
            const target = document.getElementById('stop-' + stop.id)
            target?.focus()
            target?.scrollIntoView({ block: 'center' })
          })
          new Marker({ element: pin }).setLngLat(coordinate).addTo(map)
        })
      })
      if (!bounds.isEmpty()) map.fitBounds(bounds, { padding: 50, maxZoom: 13, duration: 0 })
      map.once('load', () => {
        map.addSource('suggested-connections', { type: 'geojson', data: { type: 'FeatureCollection', features } })
        map.addLayer({
          id: 'suggested-connections',
          source: 'suggested-connections',
          type: 'line',
          paint: { 'line-color': ['get', 'color'], 'line-width': 3, 'line-dasharray': [2, 1] },
        })
      })
    }).catch(() => { if (!cancel) setError(true) })
    return () => { cancel = true; dispose?.() }
  }, [days, styleUrl])
  return <figure className="route-map">
    <div ref={container} className="map-canvas" aria-label={label} hidden={error} />
    <figcaption>{error ? unavailable : note}</figcaption>
  </figure>
}
