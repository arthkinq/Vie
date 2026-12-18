import { useEffect } from 'react'
import { Route, Routes } from 'react-router'
import { getBookmarks, getRatings } from './api'
import { setBookmarks } from './store/bookmarksSlice'
import Header from './components/Header'
import About from './pages/About'
import Film from './pages/Film'
import Home from './pages/Home'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Profile from './pages/Profile'
import Search from './pages/Search'
import Ticket from './pages/Ticket'
import { useAppDispatch, useAppSelector } from './store'
import { fetchMovies } from './store/moviesSlice'
import { setRatings } from './store/ratingsSlice'
import './index.css'
import TicketEditor from './pages/TicketEditor'
export default function App() {
  const dispatch = useAppDispatch()
  const status = useAppSelector((state) => state.movies.status)
  const token = useAppSelector((state) => state.auth.token)

  useEffect(() => {
    if (status === 'idle') {
      dispatch(fetchMovies())
    }
  }, [status, dispatch])

  useEffect(() => {
    if (!token) {
      return
    }

    let active = true

    getRatings(token)
      .then((items) => {
        if (active) {
          dispatch(setRatings(items))
        }
      })
      .catch((error) => {
        if (active) {
          console.error('Не удалось загрузить оценки', error)
        }
      })

    return () => {
      active = false
    }
  }, [token, dispatch])
  useEffect(() => {
    if (!token) {
      return
    }

    let active = true

    getBookmarks(token)
      .then((items) => {
        if (active) {
          dispatch(setBookmarks(items))
        }
      })
      .catch((error) => {
        if (active) {
          console.error('Не удалось загрузить закладки', error)
        }
      })

    return () => {
      active = false
    }
  }, [token, dispatch])

  return (
    <>
      <Header />
      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/film/:id" element={<Film />} />
          <Route path="/ticket" element={<Ticket />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
          <Route path="/ticket/:id" element={<TicketEditor />} />
        </Routes>
      </main>
    </>
  )
}
