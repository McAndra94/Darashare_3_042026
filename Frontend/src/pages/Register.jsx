import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

export default function Register() {
	const navigate = useNavigate();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirm, setConfirm] = useState("");
	const [error, setError] = useState("");

	async function handleSubmit(e) {
		e.preventDefault();
		setError("");

		if (password !== confirm) {
			setError("Les mots de passe ne correspondent pas");
			return;
		}

		try {
			await api.post("/api/auth/register", { email, password });
			navigate("/login");
		} catch (err) {
			setError(err.response?.data?.error || "Erreur inattendue");
		}
	}

	return (
		<div className="ds-page">
			<div className="ds-card">
				<h2 className="text-center">Créer un compte</h2>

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

					<div>
						<label className="form-label">Vérification du mot de passe</label>
						<input
							type="password"
							className="form-control"
							placeholder="Saisissez le à nouveau..."
							value={confirm}
							onChange={(e) => setConfirm(e.target.value)}
							aria-invalid={!!error}
						/>
					</div>

					{error && (
						<p className="error-message" style={{ color: "red" }}>
							{error}
						</p>
					)}

					<Link to="/login" className="btn-register">
						J'ai déjà un compte
					</Link>

					<button className="btn-login">Créer mon compte</button>
				</form>
			</div>
		</div>
	);
}
