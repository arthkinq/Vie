import { useMemo } from 'react'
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
  const watchedMovies = useMemo(() => {
    return movies
      .filter((movie) => (ratings[movie.id] ?? 0) > 0)
      .sort((a, b) => {
        const diff = (ratings[b.id] ?? 0) - (ratings[a.id] ?? 0)
        return diff !== 0 ? diff : a.title.localeCompare(b.title, 'ru')
      })
  }, [movies, ratings])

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

      {status === 'succeeded' && watchedMovies.length > 0 && (
        <div className="profile-watched-track">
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
