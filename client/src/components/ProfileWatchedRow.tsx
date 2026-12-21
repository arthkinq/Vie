import { useEffect, useMemo, useRef } from 'react'
import { Alert, Rate, Spin } from 'antd'
import { Link } from 'react-router'
import type { Movie } from '../api'
import FilmCard from './FilmCard'

interface ProfileWatchedRowProps {
  movies: Movie[]
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  ratings: Record<number, number>
  reviews: Record<number, string>
}

export default function ProfileWatchedRow({
  movies,
  status,
  ratings,
  reviews,
}: ProfileWatchedRowProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const isDown = useRef(false)
  const startX = useRef(0)
  const startScrollLeft = useRef(0)
  const wasDragged = useRef(false)

  const watchedMovies = useMemo(() => {
    return movies
      .filter((movie) => (ratings[movie.id] ?? 0) > 0)
      .sort((a, b) => {
        const diff = (ratings[b.id] ?? 0) - (ratings[a.id] ?? 0)
        return diff !== 0 ? diff : a.title.localeCompare(b.title, 'ru')
      })
  }, [movies, ratings])

  const hasMovies = status === 'succeeded' && watchedMovies.length > 0

  useEffect(() => {
    const el = trackRef.current
    if (!el) return

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return

      const canScrollLeft = e.deltaY < 0 && el.scrollLeft > 0
      const canScrollRight = e.deltaY > 0 && el.scrollLeft < el.scrollWidth - el.clientWidth - 1

      if (canScrollLeft || canScrollRight) {
        e.preventDefault()
        el.scrollLeft += e.deltaY
      }
    }

    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [hasMovies])

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || !trackRef.current) return

    isDown.current = true
    wasDragged.current = false
    startX.current = e.pageX - trackRef.current.offsetLeft
    startScrollLeft.current = trackRef.current.scrollLeft
  }

  const handleMouseUpOrLeave = () => {
    isDown.current = false
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDown.current || e.buttons !== 1 || !trackRef.current) {
      isDown.current = false
      return
    }

    const x = e.pageX - trackRef.current.offsetLeft
    const walk = x - startX.current

    if (Math.abs(walk) > 5) {
      wasDragged.current = true
    }

    trackRef.current.scrollLeft = startScrollLeft.current - walk
  }

  const handleClickCapture = (e: React.MouseEvent) => {
    if (wasDragged.current) {
      e.preventDefault()
      e.stopPropagation()
      wasDragged.current = false
    }
  }

  return (
    <section className="profile-section">
      <h2 className="profile-section-title">Просмотрено</h2>

      {status === 'failed' && <Alert type="error" title="Не удалось загрузить фильмы" />}

      {status !== 'failed' && status !== 'succeeded' && (
        <div className="profile-section-status">
          <Spin />
        </div>
      )}

      {status === 'succeeded' && watchedMovies.length === 0 && (
        <div className="profile-empty">
          <p className="profile-empty-text">Вы еще не оценили ни одного фильма.</p>
          <Link to="/" className="profile-empty-link">
            Перейти в каталог
          </Link>
        </div>
      )}

      {hasMovies && (
        <div
          ref={trackRef}
          className="profile-watched-track"
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          onMouseMove={handleMouseMove}
          onClickCapture={handleClickCapture}
          onDragStart={(e) => e.preventDefault()}
        >
          {watchedMovies.map((movie) => {
            const userRating = ratings[movie.id]
            const review = reviews[movie.id]

            return (
              <article key={movie.id} className="profile-watched-item">
                <div className="profile-watched-card">
                  <FilmCard movie={movie} />
                </div>

                <div className="profile-watched-details">
                  <div className="profile-watched-rating">
                    <Rate
                      className="profile-watched-stars"
                      disabled
                      allowHalf
                      count={5}
                      value={userRating / 2}
                    />
                    <span className="profile-watched-score">{userRating} / 10</span>
                  </div>

                  {review ? (
                    <p className="profile-watched-review">{review}</p>
                  ) : (
                    <Link to={`/film/${movie.id}`} className="profile-watched-add-review">
                      Оставить отзыв
                    </Link>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
