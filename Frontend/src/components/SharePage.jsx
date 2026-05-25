import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

export default function SharePage() {
	const { token } = useParams();
	const [metadata, setMetadata] = useState(null);
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(true);

	// Automatically load file information
	useEffect(() => {
		fetch(`http://localhost:3000/api/files/preview/${token}`)
			.then((res) => {
				if (!res.ok) throw new Error("Download link invalid or expired");
				return res.json();
			})
			.then((data) => {
				setMetadata(data);
				setLoading(false);
			})
			.catch((err) => {
				setError(err.message);
				setLoading(false);
			});
	}, [token]);

	// Handle download
	const handleDownload = async (e) => {
		e.preventDefault();
		setError("");

		try {
			const response = await fetch(
				`http://localhost:3000/api/files/download/${token}`,
				{
					method: "GET",
					headers: {
						"x-file-password": password,
					},
				},
			);

			if (!response.ok) {
				const errData = await response.json();
				throw new Error(errData.error || "Download failed");
			}

			// Convert into downloadable file
			const blob = await response.blob();
			const url = window.URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = metadata.original_name;
			document.body.appendChild(a);
			a.click();
			a.remove();
		} catch (err) {
			setError(err.message);
		}
	};

	if (loading)
		return <div className="p-6 text-center">Loading file details...</div>;
	if (error) return <div className="p-6 text-center text-red-500">{error}</div>;

	return (
		<div className="max-w-md mx-auto my-10 p-6 border rounded shadow-md bg-white">
			<h2 className="text-xl font-bold mb-2">Ready to download</h2>

			{/* Show metadata before downloading */}
			<div className="bg-gray-100 p-4 rounded mb-4 text-sm space-y-1">
				<p>
					<strong>Name: </strong> {metadata.original_name}
				</p>
				<p>
					<strong>Type :</strong> {metadata.file_type}
				</p>
				<p>
					<strong>Size :</strong> {(metadata.size / (1024 * 1024)).toFixed(2)}{" "}
					MB
				</p>
				<p>
					<strong>Expires :</strong>{" "}
					{new Date(metadata.expires_at).toLocaleDateString()}
				</p>
			</div>

			<form onSubmit={handleDownload} className="space-y-4">
				{metadata.is_password_protected && (
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-1">
							This file is password protected :
						</label>
						<input
							type="password"
							required
							placeholder="Enter file password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							className="w-full p-2 border rounded"
						/>
					</div>
				)}

				<button
					type="submit"
					className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 font-medium">
					Télécharger
				</button>
			</form>
		</div>
	);
}
