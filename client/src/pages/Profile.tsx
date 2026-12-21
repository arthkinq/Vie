import { useMemo } from 'react'
import { Alert, Spin } from 'antd'
import { Link, useNavigate } from 'react-router'
import type { Movie } from '../api'
import FilmRow from '../components/FilmRow'
import ProfileTicketsSection from '../components/ProfileTicketsSection'
import ProfileWatchedRow from '../components/ProfileWatchedRow'
import { useAppDispatch, useAppSelector } from '../store'
import { logout } from '../store/authSlice'
import './Profile.css'

function ProfileAvatar({ className = '' }: { className?: string }) {
  return (
    <div className={`profile-avatar ${className}`.trim()} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="currentColor">
        <path d="M50 13c-11.5 0-20 8.5-20 20 0 7.5 3.8 14.3 9.5 18.2V56c-12 3.8-22.5 13-25.5 28.5V102h72V84.5C83 69 72.5 59.8 60.5 56v-4.8C66.2 47.3 70 40.5 70 33c0-11.5-8.5-20-20-20Z" />
      </svg>
    </div>
  )
}

export default function Profile() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const token = useAppSelector((state) => state.auth.token)
  const username = useAppSelector((state) => state.auth.username)
  const { items: movies, status: moviesStatus } = useAppSelector((state) => state.movies)
  const ratings = useAppSelector((state) => state.ratings)
  const reviews = useAppSelector((state) => state.reviews)
  const bookmarks = useAppSelector((state) => state.bookmarks.bookmarks)
  const ratingsCount = Object.keys(ratings).length
  const reviewsCount = Object.keys(reviews).length
  const bookmarksCount = bookmarks.length

  const bookmarkedMovies = useMemo(() => {
    const byId = new Map(movies.map((movie) => [movie.id, movie]))
    return bookmarks.map((id) => byId.get(id)).filter((movie): movie is Movie => Boolean(movie))
  }, [movies, bookmarks])

  if (!token) {
    return (
      <div className="profile-page">
        <h1 className="profile-title">Профиль зрителя</h1>

        <section className="profile-guest">
          <ProfileAvatar className="profile-avatar-guest" />
          <p className="profile-guest-text">
            Войдите в аккаунт, чтобы видеть оценки, отзывы и список фильмов на потом.
          </p>
          <Link to="/login" className="profile-login-link">
            Войти
          </Link>
        </section>
      </div>
    )
  }

  const handleLogout = () => {
    dispatch(logout())
    navigate('/')
  }

  return (
    <div className="profile-page">
      <h1 className="profile-title">Профиль зрителя</h1>

      <section className="profile-header">
        <ProfileAvatar />

        <div className="profile-info">
          <h2 className="profile-username">{username || 'Зритель'}</h2>
          <p className="profile-stat">Оценено фильмов: {ratingsCount}</p>
          <p className="profile-stat">Отзывов: {reviewsCount}</p>
          <p className="profile-stat">Хочу посмотреть: {bookmarksCount}</p>
        </div>
      </section>

      <ProfileWatchedRow
        movies={movies}
        status={moviesStatus}
        ratings={ratings}
        reviews={reviews}
      />

      {moviesStatus === 'succeeded' && bookmarkedMovies.length > 0 ? (
        <FilmRow
          title="Хочу посмотреть"
          movies={bookmarkedMovies}
          minCount={1}
          className="profile-film-row"
        />
      ) : (
        <section className="profile-section">
          <h2 className="profile-section-title">Хочу посмотреть</h2>

          {moviesStatus === 'failed' && <Alert type="error" title="Не удалось загрузить фильмы" />}

          {moviesStatus !== 'failed' && moviesStatus !== 'succeeded' && (
            <div className="profile-section-status">
              <Spin />
            </div>
          )}

          {moviesStatus === 'succeeded' && (
            <div className="profile-empty">
              <p className="profile-empty-text">Список фильмов на потом пока пуст.</p>
              <Link to="/" className="profile-empty-link">
                Перейти в каталог
              </Link>
            </div>
          )}
        </section>
      )}

      <ProfileTicketsSection />

      <div className="profile-actions">
        <button type="button" className="profile-logout-button" onClick={handleLogout}>
          Выйти из профиля
        </button>
      </div>
    </div>
  )
}
