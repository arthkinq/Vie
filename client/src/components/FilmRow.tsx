import { useEffect, useRef } from 'react'
import type { Movie } from '../api'
import FilmCard from './FilmCard'
import './FilmRow.css'

export interface FilmRowProps {
  title: string
  movies?: Movie[]
  minCount?: number
  className?: string
}

export default function FilmRow({
  title,
  movies = [],
  minCount = 5,
  className = '',
}: FilmRowProps) {
  const trackRef = useRef<HTMLDivElement>(null)

  // флаги и координаты перетаскивания
  const isDown = useRef(false)
  const startX = useRef(0)
  const startScrollLeft = useRef(0)
  const wasDragged = useRef(false)
  //видимость ряда
  const isVisible = movies.length >= minCount

  // скролл колесиком мыши по горизонтали
  useEffect(() => {
    const el = trackRef.current
    if (!el) return

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return

      // проверка, есть ли куда скроллить ленту
      const canScrollLeft = e.deltaY < 0 && el.scrollLeft > 0
      const canScrollRight = e.deltaY > 0 && el.scrollLeft < el.scrollWidth - el.clientWidth - 1

      //заглушка скролла страницы только если ленте есть куда двигаться
      if (canScrollLeft || canScrollRight) {
        e.preventDefault()
        el.scrollLeft += e.deltaY
      }
    }

    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [isVisible])

  // нажали левую кнопку мыши
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || !trackRef.current) return

    isDown.current = true
    wasDragged.current = false
    startX.current = e.pageX - trackRef.current.offsetLeft
    startScrollLeft.current = trackRef.current.scrollLeft
  }

  // отпустили кнопку или курсор ушел
  const handleMouseUpOrLeave = () => {
    isDown.current = false
  }

  // двигаем мышь
  const handleMouseMove = (e: React.MouseEvent) => {
    // если кнопка мыши физически не зажата = ничего
    if (!isDown.current || e.buttons !== 1 || !trackRef.current) {
      isDown.current = false
      return
    }

    const x = e.pageX - trackRef.current.offsetLeft
    const walk = x - startX.current

    // если сдвиг больше 5px = перетаскивание
    if (Math.abs(walk) > 5) {
      wasDragged.current = true
    }

    trackRef.current.scrollLeft = startScrollLeft.current - walk
  }

  // отменена перехода по клику, если ленту тащили
  const handleClickCapture = (e: React.MouseEvent) => {
    if (wasDragged.current) {
      e.preventDefault()
      e.stopPropagation()
      wasDragged.current = false
    }
  }

  if (!movies || movies.length < minCount) {
    return null
  }

  return (
    <section className={`film-row ${className}`}>
      <div className="film-row-header">
        <h2 className="film-row-title">{title}</h2>
      </div>
      <div
        ref={trackRef}
        className="film-row-track"
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        onMouseMove={handleMouseMove}
        onClickCapture={handleClickCapture}
        onDragStart={(e) => e.preventDefault()}
      >
        {movies.map((movie) => (
          <div key={movie.id} className="film-row-item">
            <FilmCard movie={movie} />
          </div>
        ))}
      </div>
    </section>
  )
}
