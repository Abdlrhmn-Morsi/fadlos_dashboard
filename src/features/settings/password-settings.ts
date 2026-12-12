export interface PasswordUpdate {
    newPassword: string;
    currentPassword?: string;
    googleIdToken?: string;
}

export function passwordUpdatePayload(
    hasPassword: boolean,
    currentPassword: string,
    newPassword: string,
    googleIdToken?: string,
): PasswordUpdate {
    return hasPassword
        ? { currentPassword, newPassword }
        : { newPassword, googleIdToken };
}
