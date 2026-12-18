export type Movie = {
  id: number
  title: string
  year: number
  genres: string[]
  countries: string[]
  director: string
  rating: number
  description: string
  poster?: string
}

export type AuthResponse = {
  token: string
  username: string
}

export type Rating = {
  movieId: number
  value: number
  review: string | null
}

export type MovieReview = {
  username: string
  value: number
  review: string
}

export type Ticket = {
  id: number
  movieId: number
  image: string
  createdAt: string
}

async function checkError(response: Response) {
  if (!response.ok) {
    const data = await response.json()
    throw new Error(data.error)
  }
}

export async function getMovies(): Promise<Movie[]> {
  const response = await fetch('/api/movies')
  if (!response.ok) {
    throw new Error(`Failed to load movies: ${response.status}`)
  }
  return response.json()
}

export async function login(body: { login: string; password: string }): Promise<AuthResponse> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  await checkError(response)
  return response.json()
}

export async function register(body: {
  username: string
  mail: string
  password: string
}): Promise<AuthResponse> {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  await checkError(response)
  return response.json()
}

export async function getRatings(token: string): Promise<Rating[]> {
  const response = await fetch('/api/ratings', {
    headers: { Authorization: `Bearer ${token}` },
  })
  await checkError(response)
  return response.json()
}

export async function saveRating(
  token: string,
  movieId: number,
  value: number,
  review?: string,
): Promise<Rating> {
  const response = await fetch(`/api/ratings/${movieId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ value, review }),
  })
  await checkError(response)
  return response.json()
}

export async function deleteRating(token: string, movieId: number) {
  const response = await fetch(`/api/ratings/${movieId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  await checkError(response)
}
export async function saveBookmark(token: string, movieId: number) {
  const response = await fetch(`/api/bookmarks/${movieId}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
  })
  await checkError(response)
}
export async function deleteBookmark(token: string, movieId: number) {
  const response = await fetch(`/api/bookmarks/${movieId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  await checkError(response)
}
export async function getBookmarks(token: string): Promise<number[]> {
  const response = await fetch('/api/bookmarks', {
    headers: { Authorization: `Bearer ${token}` },
  })
  await checkError(response)
  return response.json()
}

export async function getMovieReviews(movieId: number): Promise<MovieReview[]> {
  const response = await fetch(`/api/movies/${movieId}/reviews`)
  await checkError(response)
  return response.json()
}

export async function getTickets(token: string): Promise<Ticket[]> {
  const response = await fetch('/api/tickets', {
    headers: { Authorization: `Bearer ${token}` },
  })
  await checkError(response)
  return response.json()
}

export async function saveTicket(token: string, movieId: number, image: string): Promise<Ticket> {
  const response = await fetch('/api/tickets', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ movieId, image }),
  })
  await checkError(response)
  return response.json()
}

export async function deleteTicket(token: string, id: number) {
  const response = await fetch(`/api/tickets/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  await checkError(response)
}
