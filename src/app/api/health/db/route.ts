import { NextResponse } from "next/server";
import { getPersistenceRepository } from "@/lib/persistence/repository";

export async function GET() {
  try {
    const repo = getPersistenceRepository();
    const health = await repo.healthCheck();
    return NextResponse.json(health, { status: health.healthy ? 200 : 503 });
  } catch (err) {
    return NextResponse.json(
      {
        adapter: "unknown",
        healthy: false,
        checkedAt: new Date().toISOString(),
        detail: err instanceof Error ? err.message : "Persistence configuration error",
      },
      { status: 500 },
    );
  }
}
