import { test, describe, expect } from "@odoo/hoot";
import { setupSelfPosEnv } from "../utils";
import { definePosSelfModels } from "../data/generate_model_definitions";

definePosSelfModels();

describe("pos.preset", () => {
    test("needsEmail", async () => {
        const store = await setupSelfPosEnv();
        const models = store.models;
        const preset = models["pos.preset"].get(10);

        expect(preset.needsEmail).toBe(true);
    });
});
