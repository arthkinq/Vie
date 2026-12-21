import { Link } from 'react-router'

export default function ProfileTicketsSection() {
  return (
    <section className="profile-section profile-tickets">
      <h2 className="profile-section-title">Мои билеты</h2>

      <div className="profile-tickets-placeholder">
        <p className="profile-empty-text">
          Здесь появятся ваши коллекционные билеты после сохранения.
        </p>
        <Link to="/ticket" className="profile-ticket-link">
          Создать билет
        </Link>
      </div>
    </section>
  )
}
