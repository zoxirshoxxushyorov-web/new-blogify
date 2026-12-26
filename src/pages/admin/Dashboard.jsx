import { useApi } from "../../lib/useApi";
import Status from "../../components/Status";
import PostTable from "./PostTable";

function Dashboard() {
  const { data, loading, error, reload } = useApi("posts?mine=1");
  if (loading || error) return <Status loading={loading} error={error} retry={reload} />;

  const stats = [
    ["Total posts", data.length],
    ["Published", data.filter((p) => p.status === "Published").length],
    ["Drafts", data.filter((p) => p.status === "Draft").length],
    ["Categories", new Set(data.map((p) => p.category)).size],
  ];

  return (
    <>
      <h1>Dashboard</h1>
      <p>Welcome back! Here's an overview of your posts.</p>
      <div className="stats">
        {stats.map(([label, value]) => (
          <div className="panel" key={label}><b>{value}</b><span>{label}</span></div>
        ))}
      </div>
      <div className="panel">
        <h2>Recent posts</h2>
        <PostTable posts={data} limit={4} onDeleted={reload} />
      </div>
    </>
  );
}

export default Dashboard;
