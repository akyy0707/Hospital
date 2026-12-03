import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// Mỗi test bắt đầu với localStorage và DOM sạch.
afterEach(() => {
  cleanup();
  localStorage.clear();
});
