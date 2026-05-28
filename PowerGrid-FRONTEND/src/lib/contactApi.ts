import { apiRequest } from "./api";

export interface ContactPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export async function submitContactApi(payload: ContactPayload) {
  return apiRequest<{ message: string }>("/api/v1/auth/contact", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
