import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "./index.css";
import "./App.css";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Home from "./pages/Home.jsx";
import History from "./pages/History.jsx";
import Upload from "./pages/Upload.jsx";

const router = createBrowserRouter([
	{
		path: "/",
		element: <Layout />,
		children: [
			{ index: true, element: <Home /> }, // Default page
			{ path: "/login", element: <Login /> },
			{ path: "/register", element: <Register /> },
			{ path: "/upload", element: <Upload /> },
			{
				element: <ProtectedRoute />,
				children: [{ path: "history", element: <History /> }],
			},
		],
	},
]);

createRoot(document.getElementById("root")).render(
	<StrictMode>
		<RouterProvider router={router} />
	</StrictMode>,
);
