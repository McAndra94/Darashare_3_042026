import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export default function Upload() {
    const location = useLocation();
    const navigate = useNavigate();

    const [file, setFile] = useState(location.state?.initialFile || null);
    const [password, setPassword] = useState("");
    const [expiration, setExpiration] = useState("1");

    const formatSize = (bytes) => {
        if (!bytes) return "0 Mo";
        return (bytes / (1024 * 1024)).toFixed(1).replace(".", ",") + " Mo";
    };

    const handleUpload = async (e) => {
        e.preventDefault(); 
        if (!file) return;

        const formData = new FormData();
        formData.append("file", file);
        formData.append("duration", expiration); 
        if (password) {
            formData.append("password", password); 
        }

        try {
            const response = await fetch("http://localhost:3000/api/upload", {
                method: "POST",
                body: formData,
            });

            if (response.ok) {
                navigate("/history");
            }
        } catch (error) {
            console.error("Upload process failed:", error);
        }
    };

    // If no file is selected
    if (!file) {
        return (
            <div className="ds-page">
                <div className="ds-card text-center">
                    <h2>Aucun fichier sélectionné</h2>
                    <button className="btn-login" onClick={() => navigate("/")}>
                        Retour à l'accueil
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="ds-page">
            <div className="ds-card">
                <h2 className="text-center fw-bold mb-4">Ajouter un fichier</h2>

                <div className="d-flex align-items-center justify-content-between p-3 border rounded-3 mb-4">
                    <div className="d-flex align-items-center gap-3 overflow-hidden">
                        <div className="text-secondary">📄</div>
                        <div className="text-truncate">
                            <p
                                className="mb-0 fw-medium text-truncate"
                                style={{ maxWidth: "180px" }}>
                                {file.name}
                            </p>
                            <small className="text-muted">{formatSize(file.size)}</small>
                        </div>
                    </div>
                    <label
                        className="btn border-orange text-orange btn-sm fw-bold"
                        style={{
                            cursor: "pointer",
                            color: "#d4814d",
                            borderColor: "#f8c6a0",
                        }}>
                        Changer
                        <input
                            type="file"
                            hidden
                            onChange={(e) => setFile(e.target.files[0])}
                        />
                    </label>
                </div>

                <form className="gap-3" onSubmit={handleUpload}>
                    <div className="form-group">
                        <label className="small fw-bold mb-1">Mot de passe</label>
                        <input
                            type="password"
                            placeholder="Optionnel"
                            className="form-control"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>
                    <div className="form-group">
                        <label className="small fw-bold mb-1">Expiration</label>
                        <select
                            className="form-select"
                            value={expiration}
                            onChange={(e) => setExpiration(e.target.value)}>
                            <option value="1">Une journée</option>
                            <option value="3">Trois jours</option>
                            <option value="7">Sept jours</option>
                        </select>
                    </div>
                    <button
                        type="submit"
                        className="btn-login mt-4 w-auto px-5 align-self-center">
                        Téléverser
                    </button>
                </form>
            </div>
        </div>
    );
}