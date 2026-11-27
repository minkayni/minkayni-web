import assert from "node:assert/strict";
import test from "node:test";
import { zonaPidePermiso } from "../src/scripts/batucada/region";

test("Europa y sus territorios piden la casilla del boletín", () => {
    for (const zona of ["Europe/Madrid", "Europe/London", "Europe/Zurich", "Europe/Oslo", "Atlantic/Canary", "Atlantic/Reykjavik", "Africa/Ceuta", "Indian/Reunion", "America/Martinique"]) {
        assert.equal(zonaPidePermiso(zona), true, zona);
    }
});

test("América y el resto del mundo reciben el aviso junto al botón", () => {
    for (const zona of ["America/Guayaquil", "America/Bogota", "America/New_York", "America/Argentina/Buenos_Aires", "Asia/Tokyo", "Africa/Lagos", "Atlantic/Bermuda"]) {
        assert.equal(zonaPidePermiso(zona), false, zona);
    }
});

test("sin zona horaria se va a lo seguro", () => {
    assert.equal(zonaPidePermiso(""), true);
    assert.equal(zonaPidePermiso(undefined), true);
});
