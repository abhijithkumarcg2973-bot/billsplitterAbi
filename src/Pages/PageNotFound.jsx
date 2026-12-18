import { Link } from 'react-router-dom'

function PageNotFound() {
  return (
    <main className="container app-content not-found-page">
      <div className="card text-center p-5">
        <h1 className="display-6 fw-bold">Page not found</h1>
        <Link to="/" className="btn btn-primary">Back to dashboard</Link>
      </div>
    </main>
  )
}

export default PageNotFound
