{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}
{% set cd_title = "Customer Data Directory" %}

<h1>{{ cd_title }} use cases</h1>

These guides show common patterns for integrating with the {{ cd_name }} from your application. They capture visitor activity even before an account is created, and unify it into a single profile that follows the user across sessions, devices, and applications.

---

## Before you begin

- [Enable {{ cd_name }}]({{base_path}}/guides/customer-data/enable-customer-data-directory) for your organization.
- A [machine-to-machine (M2M) application]({{base_path}}/guides/applications/register-machine-to-machine-app) is registered for your backend and set up to call the {{ cd_name }} APIs. See [Get an access token](#get-an-access-token).
- The [profile attributes]({{base_path}}/guides/customer-data/guides/manage-profile-attributes) that your activity maps to are defined, each with the merge strategy it should use.
- The [unification rules]({{base_path}}/guides/customer-data/guides/manage-unification-rules) that decide when two profiles are the same person are defined.

!!! warning "Call the {{ cd_name }} from your backend only"
    Keep the access token of the M2M application on your server. Do not send it to a browser or a mobile app. Give the application only the scopes that the use case needs. Do not give it the scopes that manage settings, profile attributes, unification rules, or organizations.

!!! note "Consent filtering"
    When your backend reads a profile, the {{ cd_name }} filters the profile by consent. The response holds the identity attributes, and the attributes of the consent categories that you pass in `consentCategoryId` and that the user consented to. {% if product_name == "WSO2 Identity Server" %}An application that the organization lists in its `system_applications` setting gets the full profile.{% endif %}

---

## Get an access token

Your backend calls the {{ cd_name }} APIs with an access token of its M2M application. The {{ cd_name }} accepts the token only when each of the following is true:

- The token is a JWT. The {{ cd_name }} rejects opaque access tokens from your applications. Only the {{ product_name }} Console calls the {{ cd_name }} with an opaque token.
- The audience (`aud`) of the token includes `iam-cds`.
- {{ product_name }} issued the token for the organization in the request path.

Otherwise, the {{ cd_name }} returns `401` with the `CDS-10002` error code.

The token must also carry the scope that the operation requires. A valid token without that scope gets `403` with the `CDS-10003` error code.

### Set up the application

1. On the Console, go to **Applications** and select your M2M application.
2. Go to the **API Authorization** tab, and authorize the Customer Data Service API resources that hold the scopes your backend needs. Authorize only those scopes. See [API resources and scopes](#api-resources-and-scopes). The use cases on this page need the following scopes:
    - `internal_cds_profile_create`, `internal_cds_profile_update`, and `internal_cds_profile_view`, from the **Customer Data Service profile management API**.
    - `internal_cds_profile_link`, from the same API, if your backend links profiles through the link API.
3. Go to the **Protocol** tab. Under **Access Token**:
    - Set **Token type** to **JWT**.
    - Add `iam-cds` to **Audience**. Keep the client ID of the application, which the field holds by default.
4. Click **Update**.

### API resources and scopes

Each Customer Data Service API resource holds the scopes of one part of the {{ cd_name }} API. Each request in the {{ cd_name }} guides names the scope that it needs.

<!-- vale WSO2-IAM.NoInformalAbbreviations = NO -->
| API resource | Scopes | Used in |
| --- | --- | --- |
| **Customer Data Service profile management API** | `internal_cds_profile_view`, `internal_cds_profile_create`, `internal_cds_profile_update`, `internal_cds_profile_delete`, `internal_cds_profile_link`, `internal_cds_profile_consent_view`, `internal_cds_profile_consent_update` | The use cases on this page{% if product_name == "WSO2 Identity Server" %}, [Search profiles]({{base_path}}/guides/customer-data/guides/search-profiles){% endif %}, and the consent records of profiles in [Manage consent]({{base_path}}/guides/customer-data/guides/manage-consent) |
| **Customer Data Service profile schema attribute management API** | `internal_cds_profile_schema_view`, `internal_cds_profile_schema_create`, `internal_cds_profile_schema_update`, `internal_cds_profile_schema_delete`, `internal_cds_profile_schema_share_view`, `internal_cds_profile_schema_share_update` | [Manage profile attributes]({{base_path}}/guides/customer-data/guides/manage-profile-attributes), and sharing attributes in [Customer data in organizations]({{base_path}}/guides/customer-data/guides/customer-data-in-organizations) |
| **Customer Data Service profile unification rule management API** | `internal_cds_unification_rule_view`, `internal_cds_unification_rule_create`, `internal_cds_unification_rule_update`, `internal_cds_unification_rule_delete`, `internal_cds_unification_rule_share_view`, `internal_cds_unification_rule_share_update` | [Manage unification rules]({{base_path}}/guides/customer-data/guides/manage-unification-rules), and sharing rules in [Customer data in organizations]({{base_path}}/guides/customer-data/guides/customer-data-in-organizations) |
| **Customer Data Service config management API** | `internal_cds_admin_config_view`, `internal_cds_admin_config_update` | [Configure matching confidence]({{base_path}}/guides/customer-data/guides/configure-matching-confidence) |
| **Customer Data Service identity resolution API** | `internal_cds_identity_resolution_view`, `internal_cds_identity_resolution_update` | [Review profile matches]({{base_path}}/guides/customer-data/guides/review-profile-matches) |
| **Customer Data Service consent category management API** | `internal_cds_consent_category_view`, `internal_cds_consent_category_create`, `internal_cds_consent_category_update`, `internal_cds_consent_category_delete` | [Manage consent]({{base_path}}/guides/customer-data/guides/manage-consent) |
| **Customer Data Service organization management API** | `internal_cds_organization_view`, `internal_cds_organization_update` | [Customer data in organizations]({{base_path}}/guides/customer-data/guides/customer-data-in-organizations) |
<!-- vale WSO2-IAM.NoInformalAbbreviations = YES -->

Use a separate M2M application for administration tasks, such as managing profile attributes, unification rules, consent categories, or settings. Don't give these scopes to the application that your customer-facing backend uses. The API resources whose names end with **(organization)** hold the `internal_org_cds_*` scopes of child organizations. See [Get an access token for a child organization]({{base_path}}/guides/customer-data/guides/customer-data-in-organizations/#get-an-access-token-for-a-child-organization).

### Request the token

Exchange the client ID and client secret of the application for a token with the client credentials grant. Request the scopes that your backend needs.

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

Send the token in the `Authorization: Bearer <access_token>` header of each request to the {{ cd_name }}.

To call the {{ cd_name }} for a child organization, get a token for the child organization instead. See [Customer data in organizations]({{base_path}}/guides/customer-data/guides/customer-data-in-organizations/#get-an-access-token-for-a-child-organization).

---

## Link profiles to users

A temporary profile has no `user_id`. When the visitor registers or signs in, the temporary profile must be linked to the user. After the link, profiles that share the `user_id` merge into one permanent profile. You can link a profile in two ways:

| Method | How it works | Requirement |
| --- | --- | --- |
| **Profile cookie** | Your backend sets the `cds_profile` cookie in the visitor's browser. {{ product_name }} reads the cookie when the visitor registers or signs in, and links the profile. | The browser must send the cookie to {{ product_name }}. Thus, your application and {{ product_name }} must use the same parent domain. You must trust every host under that domain.{% if product == "asgardeo" %} In {{ product_name }}, this needs [custom domains]({{base_path}}/guides/branding/configure-custom-domains/).{% endif %} Your application removes the cookie when the user signs out. |
| **Link API** | After the user signs in, your backend calls `POST /t/<organization-handle>/cds/api/v1/profiles/link` with the `profile_id` and the user ID. | The `internal_cds_profile_link` scope. No domain requirement. |

Choose the method that fits your setup. The profile cookie works only when your application and {{ product_name }} use the same parent domain, and only when you trust every host under that domain. The link API works with any domain. For the steps, see [Link with the profile cookie]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-with-the-profile-cookie) and [Link from your backend]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-from-your-backend).

The link API rejects the call when the profile is already linked to a different user, or when {{ product_name }} has no user with the given ID.

---

## Read and delete a profile

**Read a profile.** Pass the consent categories whose attributes you need in `consentCategoryId`, and `includeApplicationData=true` to get your application's own application data.

!!! abstract ""

    === "Request format"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'consentCategoryId=<consent_category_id>' \
        --data-urlencode 'includeApplicationData=true'
        ```

    === "Sample request"

        ```curl
        curl -G \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/c37b0eb2-d182-4547-97aa-79f8306d93a2' \
        -H 'Authorization: Bearer <access_token>' \
        --data-urlencode 'consentCategoryId=c7604f2d-7f9f-4224-b7d1-388fab6de694' \
        --data-urlencode 'includeApplicationData=true'
        ```

    === "Sample response"

        ```json
        {
          "profile_id": "c37b0eb2-d182-4547-97aa-79f8306d93a2",
          "user_id": "1c50ef2e-1df3-439c-a63d-756fe37e9141",
          "meta": {
            "created_at": "2026-12-07T17:29:17.343195Z",
            "updated_at": "2026-12-07T17:29:29.598418Z",
            "location": "{{content.cds.baseUrl}}/cds/api/v1/profiles/c37b0eb2-d182-4547-97aa-79f8306d93a2"
          },
          "identity_attributes": {
            "emailaddress": "john.smith@gmail.com",
            "givenname": "John",
            "lastname": "Smith",
            "mobile": "+15125550142",
            "username": "john.smith"
          },
          "traits": {
            "interests": ["running shoes", "outdoor gear", "trail running"],
            "loyalty_tier": "gold"
          },
          "application_data": {
            "e7eec862-7d14-4f08-9e3c-3567fc723f90": {
              "preferred_store": "Austin - Domain Northside"
            }
          },
          "merged_from": [
            {
              "profile_id": "4e7e3f3e-0d21-4724-9127-258bbd93883b",
              "reason": "system:user_id_match"
            },
            {
              "profile_id": "364f7813-6a45-4044-8082-96dfa76aad13",
              "reason": "system:user_id_match"
            }
          ]
        }
        ```

In the sample, John Smith's permanent profile holds the activity of two temporary profiles, one from each device that he used before he signed in. The traits and the application data are in the response because the profile consented to the **Personalized offers** category that covers them. See [Consent]({{base_path}}/guides/customer-data/concepts/consent) and [Manage consent]({{base_path}}/guides/customer-data/guides/manage-consent). The request needs the `internal_cds_profile_view` scope.

**Delete a profile.**

!!! abstract ""

    === "Request format"

        ```curl
        curl -X DELETE \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/<profile_id>' \
        -H 'Authorization: Bearer <access_token>'
        ```

    === "Sample request"

        ```curl
        curl -X DELETE \
        '{{content.cds.baseUrl}}/cds/api/v1/profiles/9cf61f67-27d5-460d-8d8f-495d7e03403e' \
        -H 'Authorization: Bearer <access_token>'
        ```

A successful request returns `204` with no body. A later request for the profile returns `404` with the `CDS-11001` error code. The request needs the `internal_cds_profile_delete` scope, which the use cases on this page don't need.

---

## Use cases

| Read | Use this when |
| --- | --- |
| [Unify anonymous and registered profiles]({{base_path}}/guides/customer-data/use-cases/self-registration) | A visitor interacts anonymously, then signs up, and their activity is consolidated into the new profile. |
| [Accumulate data across multiple devices]({{base_path}}/guides/customer-data/use-cases/cross-device) | A user interacts anonymously across multiple devices and then signs in, and their activity is consolidated into a single profile. |
| [Stitch user profiles across websites]({{base_path}}/guides/customer-data/use-cases/lead-stitching) | A visitor interacts anonymously across multiple applications or domains, and their activity is consolidated into a single profile based on a shared identifier, after an administrator confirms the match. |
| [Match profiles with similar details]({{base_path}}/guides/customer-data/use-cases/similar-profiles) | A person gives their details without signing in, and you check for a profile with similar details, so staff can merge the profiles or keep them apart. |

{% endif %}
