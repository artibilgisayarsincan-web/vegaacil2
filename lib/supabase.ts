// Re-export from the main supabase client to avoid duplication
export { supabase } from './supabase-client';
import { supabase } from './supabase-client';

// Incident türleri
export interface DatabaseIncident {
  id: string;
  type:
    | "health"
    | "fire"
    | "security"
    | "technical"
    | "cleaning"
    | "other";
  description: string;
  location: string;
  reporter: string;
  status:
    | "reported"
    | "acknowledged"
    | "responding"
    | "resolved";
  created_at: string;
  updated_at: string;
  assigned_to?: string;
  notes?: string;
  priority: "low" | "medium" | "high" | "critical";
}

// Gerçek zamanlı incident takibi
export const subscribeToIncidents = (
  callback: (incident: DatabaseIncident) => void,
) => {
  return supabase
    .channel("incidents")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "incidents" },
      (payload) => {
        console.log("Incident update:", payload);
        callback(payload.new as DatabaseIncident);
      },
    )
    .subscribe();
};

// Incident CRUD işlemleri
export const createIncident = async (
  incident: Omit<
    DatabaseIncident,
    "id" | "created_at" | "updated_at"
  >,
) => {
  const { data, error } = await supabase
    .from("incidents")
    .insert([incident])
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const updateIncident = async (
  id: string,
  updates: Partial<DatabaseIncident>,
) => {
  const { data, error } = await supabase
    .from("incidents")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const getIncidents = async () => {
  const { data, error } = await supabase
    .from("incidents")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
};

// Push notification token kaydetme
export const registerPushToken = async (
  userId: string,
  token: string,
) => {
  const { error } = await supabase
    .from("user_push_tokens")
    .upsert({ user_id: userId, push_token: token });

  if (error) throw error;
};