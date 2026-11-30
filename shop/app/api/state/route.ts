import { updateDb } from "@/lib/db";
import { json, options } from "@/lib/http";
import { applyMaintenanceReminders } from "@/lib/maintenance-reminders";

export async function OPTIONS() {
  return options();
}

export async function GET() {
  const state = await updateDb((current) => applyMaintenanceReminders(structuredClone(current)));
  const staff = state.staff.map(({ password: _password, ...item }) => item);
  const customers = state.customers.map(({ password: _password, ...item }) => item);
  return json({ ...state, staff, customers });
}
