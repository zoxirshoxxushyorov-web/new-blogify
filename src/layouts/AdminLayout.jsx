import { NavLink, Outlet, useNavigate, useOutletContext } from "react-router-dom";
import Logo from "../components/Logo";
import { setToken } from "../lib/api";
import "./admin.css";

function AdminLayout() {
  const navigate = useNavigate();
  const user = useOutletContext();

  const logout = () => {
    setToken(null);
    navigate("/login");
  };

  return (
    <div className="admin">
      <aside className="side">
        <div>
          <Logo />
          <small>{user.role === "admin" ? "Admin panel" : user.name}</small>
        </div>
        <nav>
          <NavLink to="/dashboard" end>Dashboard</NavLink>
          <NavLink to="/dashboard/posts">Posts</NavLink>
          <NavLink to="/dashboard/create">+ Create Post</NavLink>
        </nav>
        <button className="logout" onClick={logout}>Logout</button>
      </aside>
      <main className="admin-main">
        <Outlet context={user} />
      </main>
    </div>
  );
}

export default AdminLayout;
