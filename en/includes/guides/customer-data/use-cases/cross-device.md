{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Accumulate data across multiple devices

This use case keeps a single user's activity together even when they reach your application from more than one device.

A user interacts with the application anonymously on one device, and later does the same on another. Because neither session is signed in, each device starts as its own **temporary profile**. When the user signs in on each device, the {{ cd_name }} associates that device's profile with the authenticated user. Profiles that share the same `user_id` are then merged automatically into the one **permanent profile**, so the activity captured across devices is held together.

1. The user interacts anonymously on `device A`. A temporary profile is created and collects that activity.
2. The user interacts anonymously on `device B`. A separate temporary profile is created.
3. The user signs in on each device. The temporary profile of that device is linked to the user, through the profile cookie of that device or through the link API. Each temporary profile gains the same `user_id`.
4. Profiles that share a `user_id` are merged automatically, and the permanent profile holds the activity from both devices.

Signing in is the deterministic signal that the devices belong to the same person, so **no unification rule is required** for this scenario. Only the optional [check for an existing profile](#optional-check-for-an-existing-profile) uses unification rules.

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

=== "Sample request"

    ```bash
    curl -X POST '{{content.sdkconfig.baseUrl}}/oauth2/token' \
    -H 'Authorization: Basic <base64(client_id:client_secret)>' \
    -H 'Content-Type: application/x-www-form-urlencoded' \
    -d 'grant_type=client_credentials' \
    -d 'scope=internal_cds_profile_create internal_cds_profile_update internal_cds_profile_view'
    ```

If your backend links profiles through the link API, also request the `internal_cds_profile_link` scope.

**2. Create a temporary profile on each device.** When an anonymous visitor arrives on a device, create a profile for them. The response returns the `profile_id` and the `anonymous_profile_tracker`. Store both values in the session of that device on your server. If you use the [profile cookie]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-with-the-profile-cookie), your backend also sets the `cds_profile` cookie in that browser. Each device creates its **own** temporary profile, so `device A` and `device B` end up with separate `profile_id` and `anonymous_profile_tracker` values.

=== "Sample request"

    ```bash
    curl -X POST '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
    -H 'Authorization: Bearer <access_token>' \
    -H 'Content-Type: application/json' \
    -d '{}'
    ```

=== "Example response"

    ```json
    {
    "profile_id": "a551bebd-2d2e-4e57-9f45-b02d7505670d",
    "anonymous_profile_tracker": "526d5ef6-2648-48c4-b64d-82d3e0c271bf",
    "meta": {
        "created_at": "2026-06-05T03:38:04.834627Z",
        "updated_at": "2026-06-05T03:38:04.834627Z",
        "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/a551bebd-2d2e-4e57-9f45-b02d7505670d"
        }
    }
    ```

![Two temporary profiles in the profile list]({{base_path}}/assets/img/guides/customer-data/temporary-profiles-list.png){: width="auto" style="display: block; margin: 0;"}

**3. Capture activity against that profile.** As the visitor acts, write the activity to their profile. Each device writes to its own temporary profile, so your application needs no cross-device coordination.

Where you write the value depends on the attribute's **scope**, and you must target the same scope the attribute was defined in:

- **`traits`** — profile-wide data, shared across all your applications. Use this when the activity isn't tied to one application.
- **`application_data`** — data scoped to a single application, keyed by that application's ID. Use this when the value is meaningful only within one application.

=== "Trait (shared across apps)"

    ```bash
    curl -X PATCH '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
    -H 'Authorization: Bearer <access_token>' \
    -H 'Content-Type: application/json' \
    -d '{
      "traits": {
        "<attribute>": ["<value>"]
      }
    }'
    ```

=== "Application data (per application)"

    ```bash
    curl -X PATCH '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
    -H 'Authorization: Bearer <access_token>' \
    -H 'Content-Type: application/json' \
    -d '{
      "application_data": {
        "<application_id>": {
          "<attribute>": ["<value>"]
        }
      }
    }'
    ```

!!! note
    Unless the organization lists your application in its `system_applications` setting, your application can write only its own application data. A request that writes the application data of another application returns `403`. Your application can write its own application data only after an application data attribute is defined for it; until then, that request also returns `403`.

![Activity captured in the profile attributes section]({{base_path}}/assets/img/guides/customer-data/profile-attributes-captured.png){: width="auto" style="display: block; margin: 0;"}

**4. Link each device's profile to the user.** When the user signs in on a device, link the temporary profile of **that device** to the user. Use one of these methods:

- **Profile cookie.** On each device, your backend sets the `cds_profile` cookie with the `anonymous_profile_tracker` of that device. When the user signs in on the device, {{ product_name }} reads the cookie and links the profile of that device to the user. This method needs the same parent domain for your application and {{ product_name }}, and every host under that domain must be one that you trust. Your application also removes the cookie when the user signs out on the device. For the cookie attributes, the domain setup, and sign-out, see [Link with the profile cookie]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-with-the-profile-cookie).
- **Link API.** Your backend links the profile after the user signs in on the device. This method has no domain requirement. Send the `profile_id` of that device and the user ID. For the scope and the user ID, see [Link from your backend]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-from-your-backend).

=== "Sample request (link API)"

    ```bash
    curl -X POST '{{content.cds.baseUrl}}/cds/api/v1/profiles/link' \
    -H 'Authorization: Bearer <access_token>' \
    -H 'Content-Type: application/json' \
    -d '{
      "profile_id": "<profile_id_of_this_device>",
      "user_id": "<user_id>"
    }'
    ```

As the user signs in on each device, every one of their temporary profiles gains the same `user_id`.

**5. Profiles merge automatically.** The temporary profiles that now share the same `user_id` — one from each device — are all merged into the single permanent profile. Because multiple profiles merge into one, attributes defined with the `combine` merge strategy keep the activity from **every** device; with `overwrite`, only the last-merged device's value would survive (see [Configure](#configure)).

![The permanent profile holding activity merged from both devices]({{base_path}}/assets/img/guides/customer-data/permanent-profile-view.png){: width="auto" style="display: block; margin: 0;"}

## Optional: check for an existing profile

A visitor on a new device sometimes gives a name or an email address before signing in, for example in a contact form. Your backend can then search for a profile that already holds similar values, and decide how to create the temporary profile for this device.

Before you begin:

- Turn on [tolerant matching]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching).
- Create an active unification rule set to **Tolerant** for each attribute that you search, such as a **Name** rule on the display name. A search compares only the attributes that active rules use. See [Manage unification rules]({{base_path}}/guides/customer-data/guides/manage-unification-rules).
- Request the `internal_cds_profile_view` scope in the access token.

**1. Search for similar profiles.** Pass the values that the visitor gave as `fuzzyFilter`.

=== "Sample request"

    ```bash
    curl -G '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
    -H 'Authorization: Bearer <access_token>' \
    --data-urlencode 'fuzzyFilter=identity_attributes.displayName eq Jonathon Smyth'
    ```

=== "Example response"

    ```json
    {
      "pagination": { "count": 1, "page_size": 5 },
      "profiles": [
        {
          "profile_id": "ce82ab3a-c685-4d61-b9d0-5daa9f5e82ab",
          "meta": {
            "created_at": "2026-12-07T09:01:03.387052Z",
            "updated_at": "2026-12-07T09:01:03.387052Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/ce82ab3a-c685-4d61-b9d0-5daa9f5e82ab"
          },
          "match_score": 0.9,
          "score_breakdown": { "identity_attributes.displayName": 0.9 }
        }
      ]
    }
    ```

Profiles come back highest score first, down to the review threshold of the organization, 0.75 by default. Pass `threshold` to change the lowest score returned. For the request parameters, see [Search by similarity]({{base_path}}/guides/customer-data/guides/search-profiles/#search-by-similarity).

**2. Create the temporary profile for this device.** Choose one of the following:

- **Create the profile with the values that the visitor gave.** Send the values in the body of the create request. The {{ cd_name }} then evaluates the new profile against your unification rules, as it does for any profile:
    - When an **Exact** rule agrees, such as on the same email address, the profiles merge automatically with the default settings. When the match is a user's permanent profile, the new profile merges into it, although the visitor hasn't signed in on this device.
    - When only a **Tolerant** rule agrees, such as on a similar name, the {{ cd_name }} adds the pair to the review queue, and an administrator decides. See [Review profile matches]({{base_path}}/guides/customer-data/guides/review-profile-matches).
- **Create the profile without those values.** The profile stays separate until the visitor signs in on this device, and then merges as in step 4 of [Implement](#implement).

=== "Sample request (with the values)"

    ```bash
    curl -X POST '{{content.cds.baseUrl}}/cds/api/v1/profiles' \
    -H 'Authorization: Bearer <access_token>' \
    -H 'Content-Type: application/json' \
    -d '{
      "identity_attributes": {
        "displayName": "<name_the_visitor_gave>",
        "emailaddress": "<email_the_visitor_gave>"
      }
    }'
    ```

The {{ cd_name }} has no request that merges two profiles directly. Profiles merge only through your unification rules, or when they share a user ID.

!!! warning
    - A search result isn't proof of identity. Don't link this device's profile to the user ID of a profile that the search returned. Link it only after the visitor signs in on this device.
    - Keep search results on your server. When you request attributes, a result can hold another person's details, such as the user ID, email address, and username of a user's permanent profile. Don't show results to the visitor.
    - Send identity attributes on a temporary profile only when you trust where the values came from. If an **Exact** rule compares the email address, a matching email address merges the profile into that user's permanent profile with the default settings. See [Customer data best practices]({{base_path}}/guides/customer-data/guides/best-practices).

{% endif %}
