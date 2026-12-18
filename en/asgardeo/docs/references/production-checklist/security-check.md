# Security Checklist
Use the following list to ensure your organizations are secure in a production environment.

## Authentication
To ensure the authentication is properly configured in your organizations:

- (Recommended) Configure strong authentication for WSO2 Identity Platform administrator users. [Learn more]({{base_path}}/guides/your-identity-platform/identity-platform-self-service/#enroll-totp-for-wso2-identity-platform-users)
- Configure strong authentication for your business applications based on the application's sensitivity. [Learn more]({{base_path}}/guides/authentication/mfa/)

## Account Security
To ensure the accounts are securely configured in your organizations:

- Enable account lock to prevent brute force attacks.
- When updating email templates, follow best practices related to `HTML`.
- Disable preview features provided by WSO2 Identity Platform.

## Administrator access
To ensure administrative permissions are granted securely in your organizations:

- Grant role management and group management permissions only to trusted administrators. {{product_name}} does not restrict which roles a user with these permissions can manage. Such a user can assign any role, including the **Administrator** role, to any user, including themselves, and can add any available permission to a role.
- Do not add role or group management permissions to roles meant for limited tasks, such as help desk or support roles.
- Regularly review which users and groups are assigned roles that include these permissions. [Learn more]({{base_path}}/guides/users/manage-roles/)

## Application and connection security
To ensure the applications and connections are securely configured in your organizations:

- Securely store secrets and allow only authorized users to access secrets. The secrets that should be secured are:

    - OIDC client secret
    - IDPs-related secrets
    - User store agent secret

- Manage and maintain certificates (IDPs and Applications)

    - Key length
    - Expiry time
    - Revocation
    - Renew
    - Different certificates for different use cases

- Configure the expiry time of the following based on business requirements

    - Access token
    - Refresh token
    - ID token
    - Email OTP

- When requesting access tokens, use the specified scopes required for the specific task. Use the principle of least privilege.