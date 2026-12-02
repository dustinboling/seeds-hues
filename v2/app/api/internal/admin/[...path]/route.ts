import { INTERNAL_ADMIN_ROUTES } from "@/lib/api/internal-admin-routes";
import { writeRouter } from "@/lib/api/write-route";

export const dynamic = "force-dynamic";

export const { GET, HEAD, POST, PUT, PATCH, DELETE } = writeRouter("/api/internal/admin", INTERNAL_ADMIN_ROUTES);
