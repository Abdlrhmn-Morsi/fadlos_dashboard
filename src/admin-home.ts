import { AdminPermissions } from './types/admin-permissions';

// Match readable admin sections in sidebar order. Plan/code pages require superadmin.
const adminSections: ReadonlyArray<readonly [string, AdminPermissions]> = [
    ['/users', AdminPermissions.USERS_VIEW],
    ['/stores', AdminPermissions.STORES_VIEW],
    ['/stores/verification', AdminPermissions.STORE_VERIFICATION_VIEW],
    ['/drivers/verification', AdminPermissions.DRIVER_VERIFICATION_VIEW],
    ['/reported-reviews', AdminPermissions.REPORTED_REVIEWS_VIEW],
    ['/global-products', AdminPermissions.GLOBAL_PRODUCTS_VIEW],
    ['/global-categories', AdminPermissions.GLOBAL_CATEGORIES_VIEW],
    ['/global-addons', AdminPermissions.GLOBAL_ADDONS_VIEW],
    ['/admin-employees', AdminPermissions.ADMIN_EMPLOYEES_VIEW],
    ['/admin-roles', AdminPermissions.ADMIN_ROLES_MANAGE],
    ['/cities', AdminPermissions.CITIES_VIEW],
    ['/towns', AdminPermissions.TOWNS_VIEW],
    ['/business-types', AdminPermissions.BUSINESS_TYPES_VIEW],
    ['/business-categories', AdminPermissions.BUSINESS_CATEGORIES_VIEW],
];

export const getAdminHome = (hasPermission: (permission: string) => boolean): string => {
    if (hasPermission(AdminPermissions.ANALYTICS_VIEW)) return '/';
    return adminSections.find(([, permission]) => hasPermission(permission))?.[0] ?? '/profile-settings';
};
