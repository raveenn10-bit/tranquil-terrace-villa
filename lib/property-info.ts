import { serverGetSetting } from "./supabase-server";
import { defaultPropertyInfo, type PropertyInfo } from "./property-info-types";

export async function serverGetPropertyInfo(): Promise<PropertyInfo> {
  const saved = await serverGetSetting<Partial<PropertyInfo>>("propertyInfo");
  return { ...defaultPropertyInfo, ...(saved || {}) };
}
