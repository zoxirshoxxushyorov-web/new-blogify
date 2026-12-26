function Status({ loading, error, retry }) {
  if (loading) return <p className="empty" role="status">Loading…</p>;
  return (
    <div className="empty" role="alert">
      <p>{error.message}</p>
      <button className="btn btn-outline btn-sm" onClick={retry}>Try again</button>
    </div>
  );
}

export default Status;
