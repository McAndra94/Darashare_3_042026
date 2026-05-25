import { useNavigate } from "react-router-dom";
import { useRef } from "react";

export default function Home() {
	const navigate = useNavigate();
	const fileInputRef = useRef(null);

	const handleIconClick = () => {
		fileInputRef.current.click();
	};

	const handleFileSelection = (e) => {
		const selectedFile = e.target.files[0];
		if (selectedFile) {
			navigate("/upload", { state: { initialFile: selectedFile } });
		}
	};

	return (
		<div className="ds-page">
			<div className="upload-main">
				<h1 className="upload-title mb-4">Tu veux partager un fichier ?</h1>

				{/* Hidden Input */}
				<input
					type="file"
					ref={fileInputRef}
					onChange={handleFileSelection}
					style={{ display: "none" }}
				/>

				<div className="upload-circle shadow-lg" onClick={handleIconClick}>
					<svg
						className="cloud-upload"
						width="40"
						height="40"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24">
						<path
							strokeLinecap="round"
							strokeLinejoin="round"
							strokeWidth="1.5"
							d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
						/>
					</svg>
				</div>
			</div>
		</div>
	);
}
