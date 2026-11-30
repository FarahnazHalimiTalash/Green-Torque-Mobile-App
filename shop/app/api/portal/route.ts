import { updateDb } from "@/lib/db";
import { json, options } from "@/lib/http";
import { applyMaintenanceReminders } from "@/lib/maintenance-reminders";
import { customerSnapshot } from "@/lib/portal";

export async function OPTIONS() {
  return options();
}

export async function GET(request: Request) {
  const customerId = new URL(request.url).searchParams.get("customerId");
  if (!customerId) return json({ error: "customerId is required." }, 400);
  const state = await updateDb((current) => applyMaintenanceReminders(structuredClone(current)));
  return json(customerSnapshot(state, customerId));
}
