{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Unify anonymous and registered profiles

This use case keeps a visitor's activity attached to them as they go from an anonymous visitor to a registered user.

A visitor interacts with your application anonymously, so their activity is collected against a **temporary profile**. Later they self register and sign in. The {{ cd_name }} links that temporary profile to the new user. With the profile cookie, the temporary profile becomes the user's **permanent profile**. If the user already has a permanent profile, the two profiles merge. Either way, the activity captured before registration stays attached to the account.

1. The visitor interacts anonymously. A temporary profile is created and collects that activity.
2. The visitor self registers and signs in. The temporary profile gets the new user's `user_id`. The link comes from the profile cookie that {{ product_name }} reads, or from your backend through the link API.
3. The user's permanent profile holds the activity from before registration. With the profile cookie, the temporary profile becomes that permanent profile. If the user already has a permanent profile, the profiles that share the `user_id` merge automatically.
4. If the browser keeps the profile cookie, later activity on that browser maps to the same user until the user signs out or the session expires. After that, the cookie is no longer active, and the next request to [create a profile](#implement) with it creates a new temporary profile. Your application removes the cookie from the browser when the user signs out. See [Remove the cookie when the user signs out](#remove-the-cookie-when-the-user-signs-out).

Registration is the deterministic signal that ties the activity to the user, so **no unification rule is required** for this scenario.

## Configure

The activity captured is stored in [profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes). Add the attributes your anonymous activity maps to from the Console:

1. Go to **Customer Data**, select **Profile Attributes**, and click **Add Profile Attribute**.
2. In **Attribute**, select the scope and enter the attribute name. Click **Next**.
3. Choose the **Value Type** and the **Merge Strategy**, which controls what happens to the value when the temporary profile merges into the permanent one. Use **Combine** with **Allow Multiple Values for this attribute** to keep the values captured before registration alongside those added after.
4. Click **Finish**.

For the full field reference, see [Manage profile attributes]({{base_path}}/guides/customer-data/guides/manage-profile-attributes).

No unification rule is needed as the temporary and permanent profiles are matched by the `user_id` that the temporary profile gets when the profile is linked to the user.

## Implement

**1. Get an access token.** Exchange your M2M application's credentials for a token. The token must be a JWT with the `iam-cds` audience. To set up the application, see [Get an access token]({{base_path}}/guides/customer-data/use-cases/#get-an-access-token).

!!! abstract ""

    === "Request format"

        ```curl
        curl -X POST \
        '{{content.sdkconfig.baseUrl}}/oauth2/token' \
        -H 'Authorization: Basic <base64(client_id:client_secret)>' \
        -H 'Content-Type: application/x-www-form-urlencoded' \
        -d 'grant_type=client_credentials' \
        -d 'scope=<space_separated_scopes>'
        ```

    === "Sample request"

        ```curl
        curl -X POST \
        '{{content.sdkconfig.baseUrl}}/oauth2/token' \
        -H 'Authorization: Basic S3A3d3EyWG5GMHZSWnM5YVliTGRUNGNNMWVHYTpZaDNuVjhzUTJwTGQ2UndUejBhQ3hFNWZVazlNYQ==' \
        -H 'Content-Type: application/x-www-form-urlencoded' \
        -d 'grant_type=client_credentials' \
        -d 'scope=internal_cds_profile_create internal_cds_profile_update internal_cds_profile_view'
        ```

    === "Sample response"

        ```json
        {
          "access_token": "<JWT access token>",
          "scope": "internal_cds_profile_create internal_cds_profile_update internal_cds_profile_view",
          "token_type": "Bearer",
          "expires_in": 3600
        }
        ```

If your backend links profiles through the link API, also request the `internal_cds_profile_link` scope. See [Link from your backend](#link-from-your-backend).

**2. Create a temporary profile.** When an anonymous visitor arrives, create a profile for them. The response returns the `profile_id` and the `anonymous_profile_tracker`. Store both values in the visitor's session on your server.

!!! abstract ""

    === "Request format"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{}'
        ```

    === "Sample request"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{}'
        ```

    === "Sample response"

        ```json
        {
          "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
          "anonymous_profile_tracker": "6d7a9e88-c4d5-4607-8ee3-d3627cb192cc",
          "meta": {
            "created_at": "2026-12-07T17:29:17.060214Z",
            "updated_at": "2026-12-07T17:29:17.060214Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/4e7e3f3e-0d21-4724-9127-258bbd93883b"
          }
        }
        ```

A new profile returns `201`.

!!! note
    The response also has a `Set-Cookie` header for the `cds_profile` cookie. This header goes to your backend, not to the visitor's browser. If you use the [profile cookie](#link-with-the-profile-cookie), your backend must set the cookie in the browser.

    If the visitor's browser already has a `cds_profile` cookie, send it in the `Cookie` header of this request. If that cookie is still active, the service returns the profile of the cookie with `200 OK` and does not create a new profile.

![Temporary profile in the profile list]({{base_path}}/assets/img/guides/customer-data/temporary-profiles-list.png){: width="auto" style="display: block; margin: 0;"}

**3. Capture activity against that profile.** As the visitor acts, write the activity to their profile.

Where you write the value depends on the attribute's **scope**, and you must target the same scope the attribute was defined in:

- **`traits`** — profile-wide data, shared across all your applications. Use this when the activity isn't tied to one application.
- **`application_data`** — data scoped to a single application, keyed by that application's ID. Use this when the value is meaningful only within one application.

=== "Trait (shared across apps)"

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "traits": {
                "<attribute>": "<value>"
              }
            }'
            ```

        === "Sample request"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/4e7e3f3e-0d21-4724-9127-258bbd93883b' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "traits": {
                "interests": ["running shoes", "outdoor gear"]
              }
            }'
            ```

        === "Sample response"

            ```json
            {
              "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
              "meta": {
                "created_at": "2026-12-07T17:29:17.060214Z",
                "updated_at": "2026-12-07T17:29:17.178096Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/4e7e3f3e-0d21-4724-9127-258bbd93883b"
              }
            }
            ```

=== "Application data (per application)"

    !!! abstract ""

        === "Request format"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "application_data": {
                "<application_id>": {
                  "<attribute>": "<value>"
                }
              }
            }'
            ```

        === "Sample request"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/4e7e3f3e-0d21-4724-9127-258bbd93883b' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "application_data": {
                "e7eec862-7d14-4f08-9e3c-3567fc723f90": {
                  "preferred_store": "Austin - Domain Northside"
                }
              }
            }'
            ```

        === "Sample response"

            ```json
            {
              "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
              "meta": {
                "created_at": "2026-12-07T17:29:17.060214Z",
                "updated_at": "2026-12-07T17:29:17.250677Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/4e7e3f3e-0d21-4724-9127-258bbd93883b"
              }
            }
            ```

The response of an update is filtered by [consent]({{base_path}}/guides/customer-data/concepts/consent) as a read is, so it holds the values that you wrote only when your application can read them. In the samples, the visitor hasn't consented to any category, so the response holds only `profile_id` and `meta`.

!!! note
    Unless the organization lists your application in its `system_applications` setting, your application can write only its own application data. A request that writes the application data of another application returns `403`. Your application can write its own application data only after an application data attribute is defined for it; until then, that request also returns `403`.

![Activity captured in the profile attributes section]({{base_path}}/assets/img/guides/customer-data/profile-attributes-captured.png){: width="auto" style="display: block; margin: 0;"}

**4. Link the temporary profile to the new user.** The {{ cd_name }} must know which temporary profile belongs to the new user. Use one of these methods:

| Method | Use it when | What links the profile |
| --- | --- | --- |
| [Profile cookie](#link-with-the-profile-cookie) | Your application and the {{ product_name }} sign-in and registration pages use the same parent domain. | {{ product_name }} reads the `cds_profile` cookie when the visitor registers and when the user signs in. |
| [Link API](#link-from-your-backend) | Your application uses a different domain, or the browser cannot send the cookie to {{ product_name }}. | Your backend calls the link API after the user signs in. |

Choose the method that fits your setup. You can also use the two methods together. If the profile is already linked to the same user, the link API makes no change.

**5. The permanent profile holds the activity.** With the profile cookie, the linked temporary profile becomes the user's permanent profile, which now holds the pre-registration activity. If the user already has a permanent profile, the two profiles share the `user_id` and merge automatically. This is the case with the link API when {{ product_name }} has created a permanent profile for the user at registration.

![The permanent profile holding the pre-registration activity]({{base_path}}/assets/img/guides/customer-data/permanent-profile-view.png){: width="auto" style="display: block; margin: 0;"}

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

1. Set the `cds_profile` cookie in the visitor's browser. Do this in your backend, in the response to the visitor, after you create the temporary profile in step 2. Use the `anonymous_profile_tracker` as the value of the cookie.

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

1. Authorize your M2M application for the `internal_cds_profile_link` scope. Add this scope to the token request in step 1.{% if product_name == "WSO2 Identity Server" %} In a child organization, use the `internal_org_cds_profile_link` scope and the path of the organization. See [Customer data in organizations]({{base_path}}/guides/customer-data/guides/customer-data-in-organizations/#use-cdd-in-a-child-organization).{% endif %}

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

{% endif %}
