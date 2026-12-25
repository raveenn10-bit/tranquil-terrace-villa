/** Details the owner edits in the dashboard. Never hard-code these. */
export interface PropertyInfo {
  bankName: string;
  accountName: string;
  accountNumber: string;
  branch: string;
  wifiName: string;
  wifiPassword: string;
  /** When true, unanswered website inquiries also close dates on the public calendar. */
  inquiriesBlockDates: boolean;
}

export const defaultPropertyInfo: PropertyInfo = {
  bankName: "",
  accountName: "",
  accountNumber: "",
  branch: "",
  wifiName: "",
  wifiPassword: "",
  inquiriesBlockDates: true,
};
