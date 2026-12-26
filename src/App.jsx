import { createBrowserRouter, RouterProvider } from "react-router-dom";

import { GuestOnly, RequireAuth } from "./lib/auth";

// layouts
import PublicLayout from "./layouts/PublicLayout";
import AuthLayout from "./layouts/AuthLayout";

// pages
import Home from "./pages/public/Home";
import Posts from "./pages/public/Posts";
import PostDetail from "./pages/public/PostDetail";
import NotFound from "./pages/public/NotFound";
import Login from "./pages/auth/Login";
import SignUp from "./pages/auth/SignUp";
import AdminLayout from "./layouts/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import AdminPosts from "./pages/admin/AdminPosts";
import PostForm from "./pages/admin/PostForm";

const routes = createBrowserRouter([
  {
    path: "/dashboard",
    element: <RequireAuth />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: "posts", element: <AdminPosts /> },
          { path: "create", element: <PostForm key="new" /> },
          { path: "edit/:id", element: <PostForm /> },
        ],
      },
    ],
  },
  {
    path: "/",
    element: <PublicLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "posts", element: <Posts /> },
      { path: "posts/:id", element: <PostDetail /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  {
    element: <GuestOnly />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: "/login", element: <Login /> },
          { path: "/signup", element: <SignUp /> },
        ],
      },
    ],
  },
]);

function App() {
  return <RouterProvider router={routes} />;
}

export default App;
