import { useEffect } from "react";
import { Link, Outlet } from "react-router-dom";

export default function Layout() {
	useEffect(() => {
		fetch("http://localhost:3000/ping")
			.then((res) => res.json())
			.then(console.log)
			.catch((err) => console.log("Backend not reached"));
	}, []);
	return (
		<div className="layout">
			{/* Header */}
			<nav className="navbar px-4">
				<Link to="/" className="navbar-brand">
					DataShare
				</Link>

				<div>
					<Link to="/login" className="btn btn-dark me-2">
						Se connecter
					</Link>
				</div>
			</nav>

			{/* Main Body */}
			<main>
				<Outlet />
			</main>

			{/* Footer */}
			<footer className="footer-main">
				<span className="footer-text">Copyright DataShare© 2025</span>
			</footer>
		</div>
	);
}
