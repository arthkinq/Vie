import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import type { Movie } from '../api'
import { setupStore, type RootState } from '../store'
import Profile from './Profile'

const movies: Movie[] = [
  {
    id: 1,
    title: 'Касабланка',
    year: 1942,
    genres: ['драма'],
    countries: ['США'],
    director: 'Майкл Кёртис',
    rating: 8.5,
    description: 'История любви во время войны.',
  },
  {
    id: 2,
    title: 'Интерстеллар',
    year: 2014,
    genres: ['фантастика'],
    countries: ['США'],
    director: 'Кристофер Нолан',
    rating: 8.7,
    description: 'Путешествие через червоточину.',
  },
  {
    id: 3,
    title: 'Начало',
    year: 2010,
    genres: ['фантастика'],
    countries: ['США'],
    director: 'Кристофер Нолан',
    rating: 8.8,
    description: 'Сны внутри снов.',
  },
]

function renderProfile(preloadedState?: Partial<RootState>) {
  const store = setupStore(preloadedState)
  const result = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route path="/profile" element={<Profile />} />
          <Route path="/" element={<div>Главная страница</div>} />
          <Route path="/login" element={<div>Страница входа</div>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  )

  return { store, container: result.container }
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
})

describe('Profile page', () => {
  it('shows login prompt for guests', () => {
    renderProfile({
      auth: { token: null, username: null },
    })

    expect(screen.getByRole('heading', { level: 1, name: 'Профиль зрителя' })).toBeInTheDocument()
    const loginLink = screen.getByRole('link', { name: 'Войти' })
    expect(loginLink).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('button', { name: 'Выйти из профиля' })).not.toBeInTheDocument()
  })

  it('renders user info, counters and fallback username', () => {
    renderProfile({
      auth: { token: 'jwt-token', username: null },
      movies: { items: movies, status: 'succeeded' },
      ratings: { 1: 8, 2: 10 },
      reviews: { 2: 'Отличное кино' },
      bookmarks: { bookmarks: [3] },
    })

    expect(screen.getByRole('heading', { level: 2, name: 'Зритель' })).toBeInTheDocument()
    expect(screen.getByText('Оценено фильмов: 2')).toBeInTheDocument()
    expect(screen.getByText('Отзывов: 1')).toBeInTheDocument()
    expect(screen.getByText('Хочу посмотреть: 1')).toBeInTheDocument()
  })

  it('renders loading spinners while movies are loading', () => {
    const { container } = renderProfile({
      auth: { token: 'jwt-token', username: 'arthkinq' },
      movies: { items: [], status: 'loading' },
    })

    expect(screen.getByRole('heading', { level: 2, name: 'arthkinq' })).toBeInTheDocument()
    expect(container.querySelectorAll('.ant-spin')).toHaveLength(2)
  })

  it('renders error alerts when movies fail to load', () => {
    renderProfile({
      auth: { token: 'jwt-token', username: 'arthkinq' },
      movies: { items: [], status: 'failed' },
    })

    expect(screen.getAllByText('Не удалось загрузить фильмы')).toHaveLength(2)
  })

  it('renders empty states and ticket placeholder when lists are empty', () => {
    renderProfile({
      auth: { token: 'jwt-token', username: 'arthkinq' },
      movies: { items: movies, status: 'succeeded' },
      ratings: {},
      reviews: {},
      bookmarks: { bookmarks: [] },
    })

    expect(screen.getByText('Вы еще не оценили ни одного фильма.')).toBeInTheDocument()
    expect(screen.getByText('Список фильмов на потом пока пуст.')).toBeInTheDocument()

    const catalogLinks = screen.getAllByRole('link', { name: 'Перейти в каталог' })
    expect(catalogLinks).toHaveLength(2)
    catalogLinks.forEach((link) => expect(link).toHaveAttribute('href', '/'))

    expect(screen.getByRole('heading', { level: 2, name: 'Мои билеты' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Создать билет' })).toHaveAttribute('href', '/ticket')
  })

  it('renders watched movies sorted by rating with reviews and links', () => {
    const { container } = renderProfile({
      auth: { token: 'jwt-token', username: 'arthkinq' },
      movies: { items: movies, status: 'succeeded' },
      ratings: { 1: 8, 2: 10, 3: 8 },
      reviews: { 2: 'Очень сильный финал' },
      bookmarks: { bookmarks: [] },
    })

    const watchedItems = container.querySelectorAll('.profile-watched-item')
    expect(watchedItems).toHaveLength(3)

    expect(within(watchedItems[0] as HTMLElement).getByText('Интерстеллар')).toBeInTheDocument()
    expect(within(watchedItems[0] as HTMLElement).getByText('10 / 10')).toBeInTheDocument()
    expect(
      within(watchedItems[0] as HTMLElement).getByText('Очень сильный финал'),
    ).toBeInTheDocument()

    expect(within(watchedItems[1] as HTMLElement).getByText('Касабланка')).toBeInTheDocument()
    expect(within(watchedItems[2] as HTMLElement).getByText('Начало')).toBeInTheDocument()

    const addReviewLink = within(watchedItems[1] as HTMLElement).getByRole('link', {
      name: 'Оставить отзыв',
    })
    expect(addReviewLink).toHaveAttribute('href', '/film/1')

    const filmLink = within(watchedItems[0] as HTMLElement).getByRole('link', {
      name: /Интерстеллар/,
    })
    expect(filmLink).toHaveAttribute('href', '/film/2')
  })

  it('supports horizontal wheel and drag scrolling in watched row', () => {
    const { container } = renderProfile({
      auth: { token: 'jwt-token', username: 'arthkinq' },
      movies: { items: movies, status: 'succeeded' },
      ratings: { 1: 8, 2: 10, 3: 7 },
      reviews: {},
      bookmarks: { bookmarks: [] },
    })

    const track = container.querySelector('.profile-watched-track') as HTMLDivElement
    Object.defineProperty(track, 'clientWidth', { value: 400, configurable: true })
    Object.defineProperty(track, 'scrollWidth', { value: 1200, configurable: true })

    fireEvent.wheel(track, { deltaY: 0 })
    expect(fireEvent.wheel(track, { deltaY: 120 })).toBe(false)
    expect(track.scrollLeft).toBe(120)
    expect(fireEvent.wheel(track, { deltaY: -40 })).toBe(false)
    expect(track.scrollLeft).toBe(80)

    track.scrollLeft = 0
    expect(fireEvent.wheel(track, { deltaY: -40 })).toBe(true)

    fireEvent.mouseDown(track, { button: 1 })
    fireEvent.mouseMove(track, { buttons: 0, clientX: 50, pageX: 50 })

    fireEvent.mouseDown(track, { button: 0, clientX: 200, pageX: 200 })
    fireEvent.mouseMove(track, { buttons: 1, clientX: 140, pageX: 140 })
    expect(fireEvent.click(track)).toBe(false)
    fireEvent.mouseUp(track)

    fireEvent.mouseDown(track, { button: 0, clientX: 100, pageX: 100 })
    fireEvent.mouseMove(track, { buttons: 1, clientX: 102, pageX: 102 })
    fireEvent.mouseLeave(track)
    expect(fireEvent.click(track)).toBe(true)
    fireEvent.dragStart(track)
  })

  it('renders bookmarked movies with links and skips missing ids', () => {
    renderProfile({
      auth: { token: 'jwt-token', username: 'arthkinq' },
      movies: { items: movies, status: 'succeeded' },
      ratings: {},
      reviews: {},
      bookmarks: { bookmarks: [3, 999, 1] },
    })

    const watchlistHeading = screen.getByRole('heading', { level: 2, name: 'Хочу посмотреть' })
    const section = watchlistHeading.closest('section') as HTMLElement
    const links = within(section).getAllByRole('link')

    expect(links).toHaveLength(2)
    expect(links[0]).toHaveAttribute('href', '/film/3')
    expect(links[1]).toHaveAttribute('href', '/film/1')
  })

  it('logs out, clears store and storage, and navigates home', () => {
    localStorage.setItem('token', 'jwt-token')
    localStorage.setItem('username', 'arthkinq')
    localStorage.setItem('bookmarks', JSON.stringify([1, 2]))
    sessionStorage.setItem('token', 'jwt-token')
    sessionStorage.setItem('username', 'arthkinq')

    const { store } = renderProfile({
      auth: { token: 'jwt-token', username: 'arthkinq' },
      movies: { items: movies, status: 'succeeded' },
      ratings: { 1: 9 },
      reviews: { 1: 'Классика' },
      bookmarks: { bookmarks: [1, 2] },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Выйти из профиля' }))

    expect(screen.getByText('Главная страница')).toBeInTheDocument()
    expect(store.getState().auth).toEqual({ token: null, username: null })
    expect(store.getState().ratings).toEqual({})
    expect(store.getState().reviews).toEqual({})
    expect(store.getState().bookmarks.bookmarks).toEqual([])
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('username')).toBeNull()
    expect(localStorage.getItem('bookmarks')).toBeNull()
    expect(sessionStorage.getItem('token')).toBeNull()
    expect(sessionStorage.getItem('username')).toBeNull()
  })
})
