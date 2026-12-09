{% set product_name = "WSO2 Identity Platform" %}

{% set scim_list_user = "scim2/#/paths/Me/get" %}

{% set scim_update_user_prof = "scim2/#/operations/patchUserMe" %}

{% set scim_update_pass = "scim2/#/operations/patchUserMe" %}

{% set totp_api = "register-mfa/totp" %}

{% set backup_codes_api = "register-mfa/backup-code" %}

{% set export_user_prof = "register-mfa/export-user-info" %}

{% set manage_consent = "consent-management" %}

# Build self-service capabilities for your application

Developers can use {{ product_name }}'s REST APIs to implement self-service capabilities for the users on their business applications.

Here are some capabilities you may want to enable when you implement self-service capabilities in your business app.

- Allow users to update their user profiles
- Allow users to change passwords
- Allow users to enable MFA
- Allow users to manage consents given to applications

Once the user logs in to the business application, you can make these capabilities available to the user from the business application itself.

## Self-service APIs

You can use the following {{ product_name }} APIs to enable self-service capabilities in your business application.

- SCIM/Me Endpoint

    - [List user details]({{base_path}}/apis/{{ scim_list_user }}/)
    - [Update user profile]({{base_path}}/apis/{{ scim_update_user_prof }}/)
    - [Update user password]({{base_path}}/apis/{{ scim_update_pass }}/) — restricted for organizations created on or after 2026-04-07; use the [Self Password Update API]({{base_path}}/apis/self-password-update-rest-api/) instead (see the [restrictions](#invoke-the-self-service-apis) below).

        !!! note
            To update the password of a user, update the `value` parameter of the API payload as follows:

            ``` curl 
            {
              "schemas": [
                "urn:ietf:params:scim:api:messages:2.0:PatchOp"
              ],
              "Operations": [
                {
                  "op": "add",
                  "value": {
                    "nickName": "shaggy"
                  }
                }
              ]
            }
            ```

- Manage MFA settings and recovery
  
    - [TOTP]({{base_path}}/apis/{{ totp_api }}/)
    - [Backup codes]({{base_path}}/apis/{{ backup_codes_api }}/)

- [Export user profile]({{base_path}}/apis/{{ export_user_prof }}/)
- [Manage consent of users]({{base_path}}/apis/{{ manage_consent }}/)

!!! tip
    To let users manage their accounts through an AI agent, use the [Self-service MCP server]({{base_path}}/guides/user-self-service/self-service-mcp-server/).

## Prerequisites

You need an application that [integrates login with {{ product_name }}]({{base_path}}/guides/authentication/add-login-to-apps/) over OpenID connect standards.

Learn more about registering OIDC applications on {{ product_name }}.

- [SPA]({{base_path}}/guides/applications/register-single-page-app/)
- [Traditional Web application]({{base_path}}/guides/applications/register-oidc-web-app/)
- [Mobile appliction]({{base_path}}/guides/applications/register-mobile-app/)

## Invoke the self-service APIs

To invoke the self-service APIs from your application:

1. Once the user logs into your application, get an access token on behalf of the user.
2. Use the obtained `access_token` as a bearer token to invoke the APIs.

Given below is a sample API request for a client sending a `PATCH` request sent to the `/scim2/Me` endpoint to update the user password.

``` curl
URL:  https://api.asgardeo.io/t/<org_name>/scim2/Me
HTTP Method: PATCH
Headers:
'Content-Type: application/scim+json'
 'Authorization: Bearer <access_token>'
Data:
{
  "schemas": [
    "urn:ietf:params:scim:api:messages:2.0:PatchOp"
  ],
  "Operations": [
    {
      "op": "add",
      "value": {
        "password": "<new-password>"
      }
    }
  ]
}
```

!!! warning "SCIM 2.0 Me endpoint restrictions"
    To improve the security of self-service password management, {{ product_name }} introduced a dedicated [Self Password Update API]({{base_path}}/apis/self-password-update-rest-api/), and the My Account portal now uses this API for password updates.

    For organizations created on or after **2026-04-07**, the following apply to the SCIM 2.0 Me endpoint by default:

    - Basic Authentication is blocked. Invoke the endpoint with an OAuth2 access token instead.
    - Password updates through the Me endpoint (`PATCH /scim2/Me`) are blocked. Use the [Self Password Update API]({{base_path}}/apis/self-password-update-rest-api/) to update passwords.

    Organizations created before this date are not affected by default, so existing integrations continue to work. An administrator can apply the same restrictions by setting the `disableBasicAuthForMeEndpoint` and `disablePasswordUpdateInMeEndpoint` compatibility settings to `true`. To do so, get an access token with the `internal_config_update` scope and call:

    ``` curl
    curl --location --request PATCH 'https://api.asgardeo.io/t/<org_name>/api/server/v1/configs/compatibility-settings' \
    --header 'Content-Type: application/json' \
    --header 'Authorization: Bearer <access_token>' \
    --data '{
        "scim2": {
            "disableBasicAuthForMeEndpoint": true,
            "disablePasswordUpdateInMeEndpoint": true
        }
    }'
    ```

??? note "If you are using {{ product_name }}'s React SDK"
    You can use the <code>[httpRequest](https://github.com/asgardeo/asgardeo-auth-react-sdk/blob/main/API.md#httprequest)</code> method to invoke the APIs on {{ product_name }}'s React SDK.

    A sample of how to use the `httpRequest` method in [{{ product_name }}'s React SDK]({{base_path}}/get-started/try-your-own-app/react/) is given below:
    
    ```js
    import { useAuthContext, HttpRequestConfig } from "@asgardeo/auth-react";
    const {httpRequest } = useAuthContext();
    
       const requestConfig: HttpRequestConfig = {
                // Add API content here
                headers: {
                    "Accept": "application/json",
                    "Content-Type": "application/scim+json"
                },
                attachToken: true,
                method: "GET",
                url: "https://api.asgardeo.io/t/<org_name>/scim2/Me"
            };
            httpRequest(requestConfig).then((response: any) => {
                console.log(“request response : ”+response.data);
            }).catch((error) => {
                console.log("request error: " + error);
            })
    ```
    
    You can replace the body of `const requestConfig: HttpRequestConfig = {}` with the API you wish to invoke.
