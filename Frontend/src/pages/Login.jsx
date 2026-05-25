import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

export default function Login() {
	const navigate = useNavigate();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");

	async function handleSubmit(e) {
		e.preventDefault();
		setError("");

		try {
			const res = await api.post("/api/auth/login", { email, password });
			localStorage.setItem("datashare_token", res.data.token);
			navigate("/upload");
		} catch (err) {
			setError(err.response?.data?.error || "Erreur inattendue");
		}
	}

	return (
		<div className="ds-page">
			<div className="ds-card">
				<h2 className="text-center">Connexion</h2>

				<form onSubmit={handleSubmit}>
					<div>
						<label className="form-label">Email</label>
						<input
							type="email"
							className="form-control"
							placeholder="Saisissez votre email..."
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							aria-invalid={!!error}
						/>
					</div>

					<div>
						<label className="form-label">Mot de passe</label>
						<input
							type="password"
							className="form-control"
							placeholder="Saisissez votre mot de passe..."
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							aria-invalid={!!error}
						/>
					</div>

					{error && (
						<p className="error-message" style={{ color: "red" }}>
							{error}
						</p>
					)}

					<Link to="/register" className="btn-register">
						Créer un compte
					</Link>

					<button className="btn-login">Connexion</button>
				</form>
			</div>
		</div>
	);
}
