import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, it, expect, afterEach } from 'vitest'
import FilmRow from './FilmRow'
import type { Movie } from '../api'

const createMockMovie = (id: number): Movie =>
  ({
    id,
    title: `Фильм ${id}`,
    poster: `poster-${id}.jpg`,
    year: 2024,
    rating: 8.5,
    genres: ['триллер'],
  }) as unknown as Movie

describe('FilmRow Component', () => {
  afterEach(() => {
    cleanup()
  })

  it('не рендерит ряд, если список фильмов пустой', () => {
    const { container } = render(
      <MemoryRouter>
        <FilmRow title="Пустой ряд" movies={[]} />
      </MemoryRouter>,
    )
    expect(container.firstChild).toBeNull()
  })

  it('не рендерит ряд, если фильмов меньше 5, кроме популярного', () => {
    const movies = [1, 2, 3, 4].map(createMockMovie)
    const { container } = render(
      <MemoryRouter>
        <FilmRow title="Мало фильмов" movies={movies} />
      </MemoryRouter>,
    )
    expect(container.firstChild).toBeNull()
  })

  it('не рендерит ряд, если movies передан как undefined', () => {
    const { container } = render(
      <MemoryRouter>
        <FilmRow title="Без фильмов" movies={undefined} />
      </MemoryRouter>,
    )
    expect(container.firstChild).toBeNull()
  })

  it('рендерит заголовок и карточки, если фильмов 5 или больше', () => {
    const movies = [1, 2, 3, 4, 5].map(createMockMovie)
    const { container } = render(
      <MemoryRouter>
        <FilmRow title="ПОПУЛЯРНОЕ" movies={movies} />
      </MemoryRouter>,
    )

    const titleEl = container.querySelector('.film-row-title')
    expect(titleEl).toHaveTextContent('ПОПУЛЯРНОЕ')
    expect(screen.getByText('Фильм 1')).toBeInTheDocument()
    expect(screen.getByText('Фильм 5')).toBeInTheDocument()
  })

  it('рендерит ряд, если передан кастомный minCount (для популярного)', () => {
    const movies = [1, 2].map(createMockMovie)
    const { container } = render(
      <MemoryRouter>
        <FilmRow title="ТОП РЕЙТИНГ" movies={movies} minCount={1} />
      </MemoryRouter>,
    )

    const titleEl = container.querySelector('.film-row-title')
    expect(titleEl).toHaveTextContent('ТОП РЕЙТИНГ')
    expect(screen.getByText('Фильм 1')).toBeInTheDocument()
  })

  it('обрабатывает скролл колёсиком мыши', () => {
    const movies = [1, 2, 3, 4, 5].map(createMockMovie)
    const { container } = render(
      <MemoryRouter>
        <FilmRow title="ПОПУЛЯРНОЕ" movies={movies} />
      </MemoryRouter>,
    )
    const track = container.querySelector('.film-row-track')!

    Object.defineProperty(track, 'clientWidth', { value: 500, configurable: true })
    Object.defineProperty(track, 'scrollWidth', { value: 1500, configurable: true })

    fireEvent.wheel(track, { deltaY: 0 })

    // скролл вправо
    const wheelRight = fireEvent.wheel(track, { deltaY: 100 })
    expect(wheelRight).toBe(false)
    expect(track.scrollLeft).toBe(100)

    // скролл влево
    const wheelLeft = fireEvent.wheel(track, { deltaY: -50 })
    expect(wheelLeft).toBe(false)
    expect(track.scrollLeft).toBe(50)

    // на краях скролл страницы не блокируется
    track.scrollLeft = 0
    expect(fireEvent.wheel(track, { deltaY: -50 })).toBe(true)

    track.scrollLeft = 1000
    expect(fireEvent.wheel(track, { deltaY: 50 })).toBe(true)
  })

  it('обрабатывает перетаскивание мышью и глушит клик после перемещения', () => {
    const movies = [1, 2, 3, 4, 5].map(createMockMovie)
    const { container } = render(
      <MemoryRouter>
        <FilmRow title="ПОПУЛЯРНОЕ" movies={movies} />
      </MemoryRouter>,
    )
    const track = container.querySelector('.film-row-track')!

    // игнорирует нажатие правой/средней кнопки мыши
    fireEvent.mouseDown(track, { button: 1 })

    // зажимаем левую кнопку мыши в точке 100px
    fireEvent.mouseDown(track, { button: 0, clientX: 100, pageX: 100 })

    // сдвигаем мышь на 150px с зажатой кнопкой (buttons: 1)
    fireEvent.mouseMove(track, { buttons: 1, clientX: 150, pageX: 150 })

    // fireEvent.click возвращает false, если сработал preventDefault
    const isClickAllowed = fireEvent.click(track)
    expect(isClickAllowed).toBe(false)

    // отпускаем мышь
    fireEvent.mouseUp(track)
  })

  it('не скроллит без зажатия кнопки и сбрасывает флаг при уходе курсора', () => {
    const movies = [1, 2, 3, 4, 5].map(createMockMovie)
    const { container } = render(
      <MemoryRouter>
        <FilmRow title="ПОПУЛЯРНОЕ" movies={movies} />
      </MemoryRouter>,
    )
    const track = container.querySelector('.film-row-track')!

    // движение без нажатия
    fireEvent.mouseMove(track, { buttons: 0, clientX: 50, pageX: 50 })

    // зажали и сразу отпустили через mouseLeave
    fireEvent.mouseDown(track, { button: 0, clientX: 100, pageX: 100 })
    fireEvent.mouseLeave(track)

    // движение, если отпустили кнопку вне окна (buttons !== 1)
    fireEvent.mouseDown(track, { button: 0, clientX: 100, pageX: 100 })
    fireEvent.mouseMove(track, { buttons: 0, clientX: 110, pageX: 110 })

    // обычный клик без сдвига не должен блокироваться
    const isClickAllowed = fireEvent.click(track)
    expect(isClickAllowed).toBe(true)

    // предотвращение дефолтного dragstart браузера
    fireEvent.dragStart(track)
  })
})
