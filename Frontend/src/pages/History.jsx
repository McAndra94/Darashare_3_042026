import { useEffect, useState } from "react";
import { Trash2, Download } from "lucide-react";

async function handleDownload(token, originalName) {
	const res = await fetch(
		`http://localhost:3000/api/upload/download/${token}`,
		{
			headers: {
				Authorization: `Bearer ${localStorage.getItem("datashare_token")}`,
			},
		},
	);

	if (!res.ok) {
		alert("Impossible de télécharger le fichier");
		return;
	}

	const blob = await res.blob();
	const url = window.URL.createObjectURL(blob);

	const a = document.createElement("a");
	a.href = url;
	a.download = originalName;
	a.click();

	window.URL.revokeObjectURL(url);
}

export default function History() {
	const [files, setFiles] = useState([]);
	const token = localStorage.getItem("datashare_token");
	console.log("token:", token);

	useEffect(() => {
		fetch("http://localhost:3000/api/upload/history", {
			headers: {
				Authorization: `Bearer ${token}`,
			},
		})
			.then((res) => res.json())
			.then((data) => setFiles(data));
	}, []);
	if (!Array.isArray(files)) return null;

	return (
		<div className="history-main">
			<h1 className="history-title">Tes fichiers</h1>

			<div className="history-list">
				{files.length === 0 && (
					<p className="history-empty">Aucun fichier pour le moment.</p>
				)}

				{files.map((file) => (
					<div key={file.id} className="history-item">
						<div className="history-info">
							<span className="history-name">{file.original_name}</span>
							<span className="history-size">
								{(file.size / 1024).toFixed(1)} KB
							</span>
						</div>

						<div className="history-actions">
							<button
								className="history-btn"
								onClick={() =>
									handleDownload(file.download_token, file.original_name)
								}>
								<Download size={20} />
							</button>

							<button className="history-btn delete">
								<Trash2 size={20} />
							</button>
						</div>
					</div>
				))}
			</div>
		</div>
	);
}
