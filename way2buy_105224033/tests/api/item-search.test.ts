import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: {
      findMany: mocks.findMany,
    },
  },
}));

import { GET } from "@/app/api/v1/items/route";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.findMany.mockResolvedValue([]);
});

describe("GET /api/v1/items?q=", () => {
  it("treats SQL syntax as literal search text", async () => {
    const response = await GET(
      new Request(
        "http://localhost/api/v1/items?q=%25%27%20OR%201%3D1--%20",
      ),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual([]);
    expect(mocks.findMany).toHaveBeenCalledWith({
      where: { name: { contains: "%' OR 1=1--", mode: "insensitive" } },
      orderBy: { id: "asc" },
      take: 50,
      select: {
        id: true,
        name: true,
        description: true,
        tersedia: true,
      },
    });
  });

  it("rejects search terms longer than 50 characters", async () => {
    const response = await GET(
      new Request(`http://localhost/api/v1/items?q=${"x".repeat(51)}`),
    );

    expect(response.status).toBe(400);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.findMany).not.toHaveBeenCalled();
  });
});
