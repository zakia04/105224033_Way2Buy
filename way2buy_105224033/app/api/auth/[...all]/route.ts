import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import {
  pseudonymizeIdentity,
  recordSecurityEvent,
} from "@/lib/security/logger";

const authHandlers = toNextJsHandler(auth);

export const GET = authHandlers.GET;

async function loginActorId(request: Request): Promise<string> {
  try {
    const body: unknown = await request.clone().json();
    if (
      body &&
      typeof body === "object" &&
      "email" in body &&
      typeof body.email === "string"
    ) {
      return pseudonymizeIdentity(body.email);
    }
  } catch {
    return pseudonymizeIdentity("malformed-login-request");
  }

  return pseudonymizeIdentity("unattributed-login-request");
}

export async function POST(request: Request) {
  const isEmailLogin =
    new URL(request.url).pathname.endsWith("/sign-in/email");
  if (!isEmailLogin) {
    return authHandlers.POST(request);
  }

  const actorId = await loginActorId(request);
  let response: Response;
  try {
    response = await authHandlers.POST(request);
  } catch (error) {
    recordSecurityEvent({
      eventType: "auth.login.failure",
      severity: "ERROR",
      outcome: "failure",
      actorId,
      resource: "/api/auth/sign-in/email",
    });
    throw error;
  }

  const failed = response.status >= 400;
  recordSecurityEvent({
    eventType: failed ? "auth.login.failure" : "auth.login.success",
    severity: failed ? "WARN" : "INFO",
    outcome: failed ? "failure" : "success",
    actorId,
    resource: "/api/auth/sign-in/email",
    correlationId: request.headers.get("x-request-id") ?? undefined,
  });
  return response;
}
