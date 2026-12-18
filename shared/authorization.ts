import type { UserProfile } from './schemas'
export function accessAllowed(user: Pick<UserProfile, 'active' | 'role' | 'mustChangePassword'> | undefined, options: { admin?: boolean, allowPasswordChange?: boolean } = {}): boolean {
  return !!user?.active && (!user.mustChangePassword || !!options.allowPasswordChange) && (!options.admin || user.role === 'admin')
}
