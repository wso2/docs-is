{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Accumulate data across multiple devices

This use case keeps a single user's activity together even when they reach your application from more than one device.

A user interacts with the application anonymously on one device, and later does the same on another. Because neither session is signed in, each device starts as its own **temporary profile**. When the user signs in on each device, the {{ cd_name }} associates that device's profile with the authenticated user. Profiles that share the same `user_id` are then merged automatically into the one **permanent profile**, so the activity captured across devices is held together.

1. The user interacts anonymously on `device A`. A temporary profile is created and collects that activity.
2. The user interacts anonymously on `device B`. A separate temporary profile is created.
3. The user signs in on each device. The temporary profile of that device is linked to the user, through the profile cookie of that device or through the link API. Each temporary profile gains the same `user_id`.
4. Profiles that share a `user_id` are merged automatically, and the permanent profile holds the activity from both devices.

Signing in is the deterministic signal that the devices belong to the same person, so **no unification rule is required** for this scenario.

## Configure

The activity accumulated are stored in [profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes). What happens to those values when two profiles merge is governed by each attribute's **merge strategy**, not by any unification rule.

Add each attribute that should accumulate across devices from the Console:

1. Go to **Customer Data**, select **Profile Attributes**, and click **Add Profile Attribute**.
2. In **Attribute**, select the scope — for example **Traits**, or **Application Data** with your application selected — and enter the attribute name. Click **Next**.
3. Choose the **Value Type**.
4. Set the **Merge Strategy** to **Combine**.
5. Select **Allow Multiple Values for this attribute**, so that **Combine** keeps the values of both profiles.
6. Click **Finish**.

For the full field reference, see [Manage profile attributes]({{base_path}}/guides/customer-data/guides/manage-profile-attributes).

!!! warning

    If the merge strategy is `overwrite`, the value from the most recently merged device replaces the value captured earlier on another device, and the user appears to lose the activity from their other device. Use `combine` with **Allow Multiple Values for this attribute** selected for any attribute that should accumulate across devices. See [Manage profile attributes]({{base_path}}/guides/customer-data/guides/manage-profile-attributes).

## Implement

This is the mechanism from the overview applied **once per device**. Get an access token once, then repeat steps 2–4 on each device the user uses. Every device builds its own temporary profile, and they are reconciled when the user signs in.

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

If your backend links profiles through the link API, also request the `internal_cds_profile_link` scope.

**2. Create a temporary profile on each device.** When an anonymous visitor arrives on a device, create a profile for them. The response returns the `profile_id` and the `anonymous_profile_tracker`. Store both values in the session of that device on your server. If you use the [profile cookie]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-with-the-profile-cookie), your backend also sets the `cds_profile` cookie in that browser. Each device creates its **own** temporary profile, so `device A` and `device B` end up with separate `profile_id` and `anonymous_profile_tracker` values.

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

    === "Sample response (device B)"

        ```json
        {
          "profile_id": "364f7813-6a45-4044-8082-96dfa76aad13",
          "anonymous_profile_tracker": "f675d027-203a-4977-b838-59ee219621aa",
          "meta": {
            "created_at": "2026-12-07T17:29:29.662988Z",
            "updated_at": "2026-12-07T17:29:29.662988Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/364f7813-6a45-4044-8082-96dfa76aad13"
          }
        }
        ```

![Two temporary profiles in the profile list]({{base_path}}/assets/img/guides/customer-data/temporary-profiles-list.png){: width="auto" style="display: block; margin: 0;"}

**3. Capture activity against that profile.** As the visitor acts, write the activity to their profile. Each device writes to its own temporary profile, so your application needs no cross-device coordination.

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

        === "Sample request (device B)"

            ```curl
            curl -X PATCH \
            '{{content.cds.baseUrl}}/cds/api/v1/profiles/364f7813-6a45-4044-8082-96dfa76aad13' \
            -H 'Authorization: Bearer <access_token>' \
            -H 'Content-Type: application/json' \
            -d '{
              "traits": {
                "interests": ["trail running"]
              }
            }'
            ```

        === "Sample response (device B)"

            ```json
            {
              "profile_id": "364f7813-6a45-4044-8082-96dfa76aad13",
              "meta": {
                "created_at": "2026-12-07T17:29:29.662988Z",
                "updated_at": "2026-12-07T17:29:29.786534Z",
                "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/364f7813-6a45-4044-8082-96dfa76aad13"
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

        === "Sample request (device A)"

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

        === "Sample response (device A)"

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

The response of an update is filtered by [consent]({{base_path}}/guides/customer-data/concepts/consent) as a read is. In the samples, the visitor hasn't consented to any category, so the response holds only `profile_id` and `meta`.

!!! note
    Unless the organization lists your application in its `system_applications` setting, your application can write only its own application data. A request that writes the application data of another application returns `403`. Your application can write its own application data only after an application data attribute is defined for it; until then, that request also returns `403`.

![Activity captured in the profile attributes section]({{base_path}}/assets/img/guides/customer-data/profile-attributes-captured.png){: width="auto" style="display: block; margin: 0;"}

**4. Link each device's profile to the user.** When the user signs in on a device, link the temporary profile of **that device** to the user. Use one of these methods:

- **Profile cookie.** On each device, your backend sets the `cds_profile` cookie with the `anonymous_profile_tracker` of that device. When the user signs in on the device, {{ product_name }} reads the cookie and links the profile of that device to the user. This method needs the same parent domain for your application and {{ product_name }}, and every host under that domain must be one that you trust. Your application also removes the cookie when the user signs out on the device. For the cookie attributes, the domain setup, and sign-out, see [Link with the profile cookie]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-with-the-profile-cookie).
- **Link API.** Your backend links the profile after the user signs in on the device. This method has no domain requirement. Send the `profile_id` of that device and the user ID. For the scope and the user ID, see [Link from your backend]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-from-your-backend).

!!! abstract ""

    === "Request format (link API)"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/link' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "profile_id": "<profile_id_of_this_device>",
          "user_id": "<user_id>"
        }'
        ```

    === "Sample request (device B)"

        ```curl
        curl -X POST \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/link' \
        -H 'Authorization: Bearer <access_token>' \
        -H 'Content-Type: application/json' \
        -d '{
          "profile_id": "364f7813-6a45-4044-8082-96dfa76aad13",
          "user_id": "1c50ef2e-1df3-439c-a63d-756fe37e9141"
        }'
        ```

    === "Sample response (device B)"

        ```json
        {
          "profile_id": "364f7813-6a45-4044-8082-96dfa76aad13",
          "user_id": "1c50ef2e-1df3-439c-a63d-756fe37e9141"
        }
        ```

As the user signs in on each device, every one of their temporary profiles gains the same `user_id`. In the samples, John Smith's permanent profile then lists both temporary profiles in `merged_from`, and its `interests` hold the values from both devices. See the sample in [Read and delete a profile]({{base_path}}/guides/customer-data/use-cases/#read-and-delete-a-profile).

**5. Profiles merge automatically.** The temporary profiles that now share the same `user_id` — one from each device — are all merged into the single permanent profile. Because multiple profiles merge into one, attributes defined with the `combine` merge strategy keep the activity from **every** device; with `overwrite`, only the last-merged device's value would survive (see [Configure](#configure)).

![The permanent profile holding activity merged from both devices]({{base_path}}/assets/img/guides/customer-data/permanent-profile-view.png){: width="auto" style="display: block; margin: 0;"}

{% if product_name == "WSO2 Identity Server" %}
To recognize a returning person who gives their details before signing in, search for profiles with similar values. See [Search by similarity]({{base_path}}/guides/customer-data/guides/search-profiles/#search-by-similarity).
{% endif %}

{% endif %}
