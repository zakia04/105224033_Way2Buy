import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    order: {
      findMany: mocks.findMany,
      update: mocks.update,
      delete: mocks.delete,
    },
  },
}));

import {
  DELETE,
  GET,
  PATCH,
} from "@/app/api/admin/orders/route";

const adminToken = "synthetic-admin-token";
const request = (
  method: string,
  authorization?: string,
  body?: string,
) =>
  new Request("http://localhost/api/admin/orders", {
    method,
    headers: {
      ...(authorization ? { authorization } : {}),
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body,
  });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("ADMIN_API_TOKEN", adminToken);
  mocks.findMany.mockResolvedValue([]);
  mocks.update.mockResolvedValue({ id: "order-synthetic", status: "PENDING" });
  mocks.delete.mockResolvedValue({});
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("legacy admin orders access", () => {
  it("rejects requests without a Bearer token for every mutation/read method", async () => {
    const getResponse = await GET(request("GET"));
    const patchResponse = await PATCH(request("PATCH"));
    const deleteResponse = await DELETE(request("DELETE"));

    expect(getResponse.status).toBe(401);
    expect(patchResponse.status).toBe(401);
    expect(deleteResponse.status).toBe(401);
    expect(mocks.findMany).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.delete).not.toHaveBeenCalled();
  });

  it("rejects an incorrect token without querying orders", async () => {
    const response = await GET(request("GET", "Bearer invalid-token"));

    expect(response.status).toBe(401);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("allows a valid synthetic admin token and selects no encrypted address fields", async () => {
    const response = await GET(
      request("GET", `Bearer ${adminToken}`),
    );

    expect(response.status).toBe(200);
    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.not.objectContaining({
          destinationCiphertext: true,
          destinationIv: true,
          destinationAuthTag: true,
        }),
      }),
    );
  });
});
