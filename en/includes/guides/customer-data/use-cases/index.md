{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}
{% set cd_title = "Customer Data Directory" %}

<h1>{{ cd_title }} use cases</h1>

These guides show common patterns for integrating with the {{ cd_name }} from your application. They capture visitor activity even before an account is created, and unify it into a single profile that follows the user across sessions, devices, and applications.

---

## Before you begin

- [Enable {{ cd_name }}]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory) for your organization.
- A [machine-to-machine (M2M) application]({{base_path}}/guides/applications/register-machine-to-machine-app) is registered for your backend and set up to call the {{ cd_name }} APIs. See [Set up API access]({{base_path}}/guides/customer-data/get-started/set-up-api-access/).
- The [profile attributes]({{base_path}}/guides/customer-data/profile-data/manage-profile-attributes) that your activity maps to are defined, each with the merge strategy it should use.
- For scenarios that match attribute values, define the [unification rules]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules) that decide when two profiles are the same person. The registration and cross-device scenarios link by user ID and need no unification rule.

!!! warning "Call the {{ cd_name }} from your backend only"
    Keep the access token of the M2M application on your server. Do not send it to a browser or a mobile app. Give the application only the scopes that the use case needs. Do not give it the scopes that manage settings, profile attributes, unification rules, or organizations.

!!! note "Consent filtering"
    When your backend reads a profile, the {{ cd_name }} filters the profile by consent. See [How consent filters a profile]({{base_path}}/guides/customer-data/concepts/consent#how-consent-filters-a-profile).

---

## Related tasks

- <span id="get-an-access-token"></span>[Get an access token]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token)
- <span id="set-up-the-application"></span>[Set up the application]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#set-up-the-application)
- <span id="request-the-token"></span>[Request the token]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token)
- <span id="api-resources-and-scopes"></span>[API resources and scopes]({{base_path}}/references/customer-data/api-resources-and-scopes/)
- <span id="link-profiles-to-users"></span>[Link profiles to users]({{base_path}}/guides/customer-data/profiles/link-anonymous-profiles-to-users/)
- <span id="read-and-delete-a-profile"></span>[View a profile]({{base_path}}/guides/customer-data/profiles/manage-profiles/#view-a-profile) or [delete a profile]({{base_path}}/guides/customer-data/profiles/manage-profiles/#delete-a-profile)

## Use cases

| Read | Use this when |
| --- | --- |
| [Unify anonymous and registered profiles]({{base_path}}/guides/customer-data/use-cases/unify-anonymous-and-registered-profiles) | A visitor interacts anonymously, then signs up, and their activity is consolidated into the new profile. |
| [Accumulate data across multiple devices]({{base_path}}/guides/customer-data/use-cases/accumulate-data-across-devices) | A user interacts anonymously across multiple devices and then signs in, and their activity is consolidated into a single profile. |
| [Stitch user profiles across websites]({{base_path}}/guides/customer-data/use-cases/stitch-profiles-across-websites) | A visitor interacts anonymously across multiple applications or domains, and their activity is consolidated into a single profile based on a shared identifier, after an administrator confirms the match. |
| [Match profiles with similar details]({{base_path}}/guides/customer-data/use-cases/match-profiles-with-similar-details) | A person gives their details without signing in, and you check for a profile with similar details, so staff can merge the profiles or keep them apart. |

{% endif %}
