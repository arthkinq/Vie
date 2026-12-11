import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Movie } from '../api'
import { setupStore } from '../store'
import { fetchMovies } from '../store/moviesSlice'
import { setRating } from '../store/ratingsSlice'
import Home from './Home'

const movies: Movie[] = [1, 2, 3, 4, 5].map((id) => ({
  id,
  title: `Фильм ${id}`,
  year: 2000 + id,
  genres: ['драма'],
  countries: ['США'],
  director: 'Режиссёр',
  rating: 7 + id * 0.2,
  description: 'Описание.',
}))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Home', () => {
  it('reuses one worker for rating updates and terminates it on unmount', async () => {
    const postMessage = vi.fn()
    const terminate = vi.fn()
    let created = 0
    let onMessage: ((event: MessageEvent<number[]>) => void) | null = null

    class MockWorker {
      postMessage = postMessage
      terminate = terminate

      constructor() {
        created += 1
      }

      set onmessage(fn: ((event: MessageEvent<number[]>) => void) | null) {
        onMessage = fn
      }
    }

    vi.stubGlobal('Worker', MockWorker)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => movies }))

    const store = setupStore()
    await store.dispatch(fetchMovies())

    const { unmount } = render(
      <Provider store={store}>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </Provider>,
    )

    expect(created).toBe(1)
    expect(postMessage).not.toHaveBeenCalled()

    act(() => {
      store.dispatch(setRating({ filmId: 1, value: 2 }))
    })
    await waitFor(() => {
      expect(postMessage).toHaveBeenCalledTimes(1)
    })

    act(() => {
      store.dispatch(setRating({ filmId: 2, value: 3 }))
    })
    await waitFor(() => {
      expect(postMessage).toHaveBeenCalledTimes(2)
    })

    expect(created).toBe(1)
    expect(postMessage).toHaveBeenLastCalledWith({ movies, ratings: { 1: 2, 2: 3 } })
    expect(screen.queryByText(/РЕПЕРТУАР ПОД/)).not.toBeInTheDocument()

    act(() => {
      onMessage?.({ data: [5, 4, 3, 2, 1] } as MessageEvent<number[]>)
    })
    expect(screen.getByText(/РЕПЕРТУАР ПОД/)).toBeInTheDocument()

    unmount()
    expect(terminate).toHaveBeenCalledTimes(1)
  })
})
