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
2. Go to the **API Authorization** tab, and authorize the Customer Data Service API resources that hold the scopes your backend needs. Authorize only those scopes. The use cases on this page need the following scopes:
    - `internal_cds_profile_create`, `internal_cds_profile_update`, and `internal_cds_profile_view`, from the **Customer Data Service profile management API**.
    - `internal_cds_profile_link`, from the same API, if your backend links profiles through the link API.
3. Go to the **Protocol** tab. Under **Access Token**:
    - Set **Token type** to **JWT**.
    - Add `iam-cds` to **Audience**. Keep the client ID of the application, which the field holds by default.
4. Click **Update**.

### Request the token

Exchange the client ID and client secret of the application for a token with the client credentials grant. Request the scopes that your backend needs.

=== "Sample request"

    ```bash
    curl -X POST '{{content.sdkconfig.baseUrl}}/oauth2/token' \
    -H 'Authorization: Basic <base64(client_id:client_secret)>' \
    -H 'Content-Type: application/x-www-form-urlencoded' \
    -d 'grant_type=client_credentials' \
    -d 'scope=internal_cds_profile_create internal_cds_profile_update internal_cds_profile_view'
    ```

Send the token in the `Authorization: Bearer <access_token>` header of each request to the {{ cd_name }}.

To call the {{ cd_name }} for a child organization, get a token for the child organization instead. See [Customer data in organizations]({{base_path}}/guides/customer-data/guides/customer-data-in-organizations/#get-an-access-token-for-a-child-organization).

---

## Link profiles to users

A temporary profile has no `user_id`. When the visitor registers or signs in, the temporary profile must be linked to the user. After the link, profiles that share the `user_id` merge into one permanent profile. You can link a profile in two ways:

| Method | How it works | Requirement |
|---|---|---|
| **Profile cookie** | Your backend sets the `cds_profile` cookie in the visitor's browser. {{ product_name }} reads the cookie when the visitor registers or signs in, and links the profile. | The browser must send the cookie to {{ product_name }}. Thus, your application and {{ product_name }} must use the same parent domain. You must trust every host under that domain.{% if product == "asgardeo" %} In {{ product_name }}, this needs [custom domains]({{base_path}}/guides/branding/configure-custom-domains/).{% endif %} Your application removes the cookie when the user signs out. |
| **Link API** | After the user signs in, your backend calls `POST /t/<organization-handle>/cds/api/v1/profiles/link` with the `profile_id` and the user ID. | The `internal_cds_profile_link` scope. No domain requirement. |

Choose the method that fits your setup. The profile cookie works only when your application and {{ product_name }} use the same parent domain, and only when you trust every host under that domain. The link API works with any domain. For the steps, see [Link with the profile cookie]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-with-the-profile-cookie) and [Link from your backend]({{base_path}}/guides/customer-data/use-cases/self-registration/#link-from-your-backend).

The link API rejects the call when the profile is already linked to a different user, or when {{ product_name }} has no user with the given ID.

---

## Use cases

| Read | Use this when |
|---|---|
| [Unify anonymous and registered profiles]({{base_path}}/guides/customer-data/use-cases/self-registration) | A visitor interacts anonymously, then signs up, and their activity is consolidated into the new profile. |
| [Accumulate data across multiple devices]({{base_path}}/guides/customer-data/use-cases/cross-device) | A user interacts anonymously across multiple devices and then signs in, and their activity is consolidated into a single profile. |
| [Stitch user profiles across websites]({{base_path}}/guides/customer-data/use-cases/lead-stitching) | A visitor interacts anonymously across multiple applications or domains, and their activity is consolidated into a single profile based on a shared identifier. |

{% endif %}
