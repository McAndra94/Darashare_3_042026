describe("DataShare MVP Tests", () => {
	it("Navigue depuis la page Home vers la page Upload", () => {
		// Intercept the backend ping
		cy.intercept("GET", "http://localhost:3000/ping", {
			body: { status: "ok" },
		}).as("ping");

		// Home page check
		cy.visit("http://localhost:5173");

		cy.contains("Tu veux partager un fichier ?").should("be.visible");

		// Simulate file selection
		cy.get('input[type="file"]').selectFile(
			{
				contents: Cypress.Buffer.from("file contents"),
				fileName: "test-image.png",
				lastModified: Date.now(),
			},
			{ force: true },
		);

		// Check the URL changed to /upload
		cy.url({ timeout: 30 }).should("include", "/upload");

		// Check the Add File button is visible
		cy.contains("Ajouter un fichier").should("be.visible");
	});
});
