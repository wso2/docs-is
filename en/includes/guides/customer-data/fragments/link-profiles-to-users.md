## Link with the profile cookie

A browser sends a cookie only to the domain for which the cookie is set. Thus, the `cds_profile` cookie gets to {{ product_name }} only when your application and the {{ product_name }} pages use the same parent domain.

{% if product == "asgardeo" %}
!!! note "Custom domains are necessary"
    By default, {{ product_name }} serves the sign-in and registration pages on `accounts.asgardeo.io` and its services on `api.asgardeo.io`. Your application cannot set a cookie for these domains. To use the profile cookie, [configure custom domains]({{base_path}}/guides/branding/configure-custom-domains/) under the parent domain of your application. For example, if your application runs on `www.example.com`, use `accounts.example.com` and `api.example.com`.

    If you cannot use custom domains, [link from your backend](#link-from-your-backend).
{% else %}
!!! note
    Serve {{ product_name }} on a host name under the parent domain of your application. For example, if your application runs on `www.example.com`, use `login.example.com` for {{ product_name }}. If this is not possible, [link from your backend](#link-from-your-backend).
{% endif %}

!!! warning "Trust every host under the cookie domain"
    The browser sends the `cds_profile` cookie to every host under the domain of the cookie. Any of those hosts can also set its own `cds_profile` cookie for that domain. Use the profile cookie only when you operate and trust every host under that parent domain. Set the cookie on the narrowest parent domain that covers both your application and {{ product_name }}. If other teams or third parties run sites under that domain, [link from your backend](#link-from-your-backend) instead.

1. Set the `cds_profile` cookie in the visitor's browser. Do this in your backend, in the response to the visitor, after you create the temporary profile. Use the `anonymous_profile_tracker` as the value of the cookie.

    ```http
    Set-Cookie: cds_profile=<anonymous_profile_tracker>; Domain=example.com; Path=/; Secure; HttpOnly; SameSite=Lax
    ```

    | Attribute | Value |
    | --- | --- |
    | `Domain` | The parent domain of your application and {{ product_name }}, for example `example.com`. |
    | `Path` | `/` |
    | `Secure` | Set it. The browser then sends the cookie only over HTTPS. |
    | `HttpOnly` | Set it. Scripts on the page then cannot read the cookie. |
    | `SameSite` | `Lax`. Do not use `Strict`. A browser does not send a `Strict` cookie in a navigation that another site starts, for example the return from a social login provider. |
    | `Max-Age` or `Expires` | Optional. Keep the cookie for as long as you keep the anonymous activity of the visitor. |

2. When the visitor self registers, the {{ product_name }} registration page reads the `cds_profile` cookie and sends its value with the registration. When {{ product_name }} creates the user, the {{ cd_name }} gives the temporary profile the `user_id` of the new user.

3. When the user signs in, {{ product_name }} reads the `cds_profile` cookie again. If the profile of the cookie does not have a user yet, it gets the `user_id` of the user who signed in. If that user already has a permanent profile, the two profiles merge.

4. When the user signs out, remove the cookie. See [Remove the cookie when the user signs out](#remove-the-cookie-when-the-user-signs-out).

### Remove the cookie when the user signs out

Your application owns the `cds_profile` cookie in the browser. When the user signs out or the session expires, {{ product_name }} stops linking the cookie to the user's profile. It does not remove the cookie from the browser. Remove the cookie in your backend's response to the sign-out request, with the same `Domain` and `Path` that you set it with:

```http
Set-Cookie: cds_profile=; Domain=example.com; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax
```

Also clear the `profile_id` and the `anonymous_profile_tracker` that you stored in the session on your server, and create a new temporary profile for the activity that follows. Removing the cookie and the stored values keeps the activity of the next person who uses the browser apart from the profile of the user who signed out. This matters most on shared devices.

!!! note
    When an application forces the user to sign in again, for example with OIDC `prompt=login` or `max_age=0`, or with SAML `ForceAuthn`, {{ product_name }} does not detect that the previous session expired. The cookie then stays linked to the profile of the previous user. Remove the cookie at sign-out. When a session expires, no sign-out happens, so also remove the cookie in your response before you send the user to sign in again. A new sign-in on the browser then starts from a new temporary profile.

## Link from your backend

With the link API, your backend links the temporary profile to the user after the user signs in. This method has no domain requirement.

1. Authorize your M2M application for the `internal_cds_profile_link` scope. Add this scope to your token request. In a child organization, use the `internal_org_cds_profile_link` scope and the path of the organization. See [Configure CDD access for child organizations]({{base_path}}/guides/customer-data/administration/configure-child-organization-access/#use-cdd-in-a-child-organization).

2. After the user self registers and signs in to your application, get the user ID. By default, the `sub` claim of the ID token holds the user ID.

    !!! note
        If you configured an [alternate subject attribute]({{base_path}}/guides/authentication/user-attributes/enable-attributes-for-oidc-app/#select-an-alternate-subject-attribute) for the application, the `sub` claim does not hold the user ID. Then get the user ID from a different attribute.

3. Call the link API. Send the `profile_id` from the visitor's session and the user ID.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/link' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "profile_id": "<profile_id>",
              "user_id": "<user_id>"
            }'
            ```

        === "Sample request"

            ```curl
            curl -X POST \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/link' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
              "user_id": "1c50ef2e-1df3-439c-a63d-756fe37e9141"
            }'
            ```

        === "Sample response"

            ```json
            {
              "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
              "user_id": "1c50ef2e-1df3-439c-a63d-756fe37e9141"
            }
            ```

    {{ product_name }} creates a permanent profile for the user at registration. The linked temporary profile then merges into it. The link response returns the ID of the temporary profile. To find the permanent profile, get the temporary profile: its `merged_to` field gives the `profile_id` of the permanent profile. Use that ID for the user from then on. A user created before the {{ cd_name }} was enabled can have no profile yet. In that case, the temporary profile becomes the user's profile and takes the user's attributes from {{ product_name }}. The link API rejects the call if {{ product_name }} has no user with the user ID, or if the profile is already linked to a different user.

4. Get the temporary profile to find the permanent profile of the user.

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample request"

            ```curl
            curl -X GET \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/4e7e3f3e-0d21-4724-9127-258bbd93883b' \
            -H 'Authorization: Bearer <access_token>'
            ```

        === "Sample response"

            ```json
            {
              "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
              "user_id": "1c50ef2e-1df3-439c-a63d-756fe37e9141",
              "meta": {
                "created_at": "2026-12-07T17:29:17.343195Z",
                "updated_at": "2026-12-07T17:29:17.343195Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/c37b0eb2-d182-4547-97aa-79f8306d93a2"
              },
              "identity_attributes": {
                "emailaddress": "john.smith@gmail.com",
                "givenname": "John",
                "lastname": "Smith",
                "mobile": "+15125550142",
                "username": "john.smith"
              },
              "merged_to": {
                "profile_id": "c37b0eb2-d182-4547-97aa-79f8306d93a2",
                "reason": "system:user_id_match"
              }
            }
            ```

    The response holds the data of the permanent profile, and `meta.location` points to it. `merged_to.profile_id` is the ID to use for the user from then on.
