{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# {% if product_name == "WSO2 Identity Server" %}Link profiles at registration{% else %}Unify anonymous and registered profiles{% endif %}

{% if product_name == "WSO2 Identity Server" %}
!!! tip
    To try the whole journey from a terminal first, follow the quick start [Unify anonymous and registered profiles]({{base_path}}/guides/customer-data/use-cases/unify-anonymous-registered-profiles).
{% endif %}

This use case keeps a visitor's activity attached to them as they go from an anonymous visitor to a registered user.

A visitor interacts with your application anonymously, so their activity is collected against a **temporary profile**. Later they self register and sign in. The {{ cd_name }} links that temporary profile to the new user. With the profile cookie, the temporary profile becomes the user's **permanent profile**. If the user already has a permanent profile, the two profiles merge. Either way, the activity captured before registration stays attached to the account.

1. The visitor interacts anonymously. A temporary profile is created and collects that activity.
2. The visitor self registers and signs in. The temporary profile gets the new user's `user_id`. The link comes from the profile cookie that {{ product_name }} reads, or from your backend through the link API.
3. The user's permanent profile holds the activity from before registration. With the profile cookie, the temporary profile becomes that permanent profile. If the user already has a permanent profile, the profiles that share the `user_id` merge automatically.
4. If the browser keeps the profile cookie, later activity on that browser maps to the same user until the user signs out or the session expires. After that, the cookie is no longer active, and the next request to [create a profile](#implement) with it creates a new temporary profile. Your application removes the cookie from the browser when the user signs out. See [Remove the cookie when the user signs out]({{base_path}}/guides/customer-data/profiles/link-anonymous-profiles-to-users/#remove-the-cookie-when-the-user-signs-out).

Registration is the deterministic signal that ties the activity to the user, so **no unification rule is required** for this scenario.

## Configure

The activity captured is stored in [profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes). Add the attributes your anonymous activity maps to from the Console:

1. Go to **Customer Data**, select **Profile Attributes**, and click **Add Profile Attribute**.
2. In **Attribute**, select the scope and enter the attribute name. Click **Next**.
3. Choose the **Value Type** and the **Merge Strategy**, which controls what happens to the value when the temporary profile merges into the permanent one. Use **Combine** with **Allow Multiple Values for this attribute** to keep the values captured before registration alongside those added after.
4. Click **Finish**.

For the full field reference, see [Manage profile attributes]({{base_path}}/guides/customer-data/profile-data/manage-profile-attributes).

No unification rule is needed as the temporary and permanent profiles are matched by the `user_id` that the temporary profile gets when the profile is linked to the user.

## Implement

**1. Get an access token.** Exchange your M2M application's credentials for a token. The token must be a JWT with the `iam-cds` audience. To set up the application, see [Get an access token]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token).

{% include "../fragments/backend-token-example.md" %}

If your backend links profiles through the link API, also request the `internal_cds_profile_link` scope. See [Link from your backend]({{base_path}}/guides/customer-data/profiles/link-anonymous-profiles-to-users/#link-from-your-backend).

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
    The response also has a `Set-Cookie` header for the `cds_profile` cookie. This header goes to your backend, not to the visitor's browser. If you use the [profile cookie]({{base_path}}/guides/customer-data/profiles/link-anonymous-profiles-to-users/#link-with-the-profile-cookie), your backend must set the cookie in the browser.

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
| [Profile cookie]({{base_path}}/guides/customer-data/profiles/link-anonymous-profiles-to-users/#link-with-the-profile-cookie) | Your application and the {{ product_name }} sign-in and registration pages use the same parent domain. | {{ product_name }} reads the `cds_profile` cookie when the visitor registers and when the user signs in. |
| [Link API]({{base_path}}/guides/customer-data/profiles/link-anonymous-profiles-to-users/#link-from-your-backend) | Your application uses a different domain, or the browser cannot send the cookie to {{ product_name }}. | Your backend calls the link API after the user signs in. |

Choose the method that fits your setup. You can also use the two methods together. If the profile is already linked to the same user, the link API makes no change.

**5. The permanent profile holds the activity.** With the profile cookie, the linked temporary profile becomes the user's permanent profile, which now holds the pre-registration activity. If the user already has a permanent profile, the two profiles share the `user_id` and merge automatically. This is the case with the link API when {{ product_name }} has created a permanent profile for the user at registration.

![The permanent profile holding the pre-registration activity]({{base_path}}/assets/img/guides/customer-data/permanent-profile-view.png){: width="auto" style="display: block; margin: 0;"}

{% include "../fragments/link-profiles-to-users.md" %}

{% endif %}
