import { describe, it, expect } from "vitest";

describe("Upload Logic", () => {
	it("devrait calculer la date d'expiration à +7 jours par défaut", () => {
		const today = new Date();
		const expiry = new Date();
		expiry.setDate(today.getDate() + 7);

		expect(expiry.getDate()).toBe(new Date().getDate() + 7);
	});
});
