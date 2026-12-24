import { db } from "@/lib/db";

/**
 * Check if a user has a specific permission
 * @param userId - The user's ID
 * @param permissionCode - The permission code to check (e.g., "user.view")
 * @returns Promise<boolean> - True if user has permission or bypass flag is set
 */
export async function hasPermission(
  userId: string,
  permissionCode: string
): Promise<boolean> {
  try {
    const user = await db()
      .orm.public.User.select("id")
      .include("role", (role) =>
        role
          .select("byPassAllFeatures")
          .include("RolePermission", (rp) =>
            rp.include("permission", (p) => p.select("code", "isActive")),
          ),
      )
      .first({ id: userId });

    if (!user || !user.role) {
      return false;
    }

    // Check if role has bypass flag
    if (user.role.byPassAllFeatures) {
      return true;
    }

    // Check if user has the specific permission
    return user.role.RolePermission.some(
      (rp) => rp.permission?.code === permissionCode && rp.permission?.isActive,
    );
  } catch (error) {
    console.error("Error checking permission:", error);
    return false;
  }
}

/**
 * Check if a user has a specific permission and throw error if not
 * @param userId - The user's ID
 * @param permissionCode - The permission code to check (e.g., "user.view")
 * @throws Error if user doesn't have permission
 */
export async function requirePermission(
  userId: string,
  permissionCode: string
): Promise<void> {
  const allowed = await hasPermission(userId, permissionCode);

  if (!allowed) {
    throw new Error(`Permission denied: ${permissionCode}`);
  }
}
